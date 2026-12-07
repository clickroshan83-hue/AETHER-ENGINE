import * as THREE from 'three';
import { degToRad } from '@aether/shared';
import {
  MESH_PRIMITIVES,
  type MaterialDef,
  type PrimitiveType,
  type SceneNode,
} from '@aether/project-format';
import {
  applyMaterialDef,
  createStandardMaterial,
  type TextureProvider,
} from '../materials/materials';

/** Everything the scene needs from the host app besides the node data itself. */
export interface SceneResources extends TextureProvider {
  getModel(assetId: string): THREE.Object3D | undefined;
}

export interface SyncOptions {
  /** Show light/camera gizmos (editor only). */
  editorGizmos: boolean;
  shadows: boolean;
}

type EntryKind = 'mesh' | 'directional' | 'point' | 'camera' | 'model';

interface Entry {
  kind: EntryKind;
  root: THREE.Object3D;
  signature: string;
  material: THREE.MeshStandardMaterial | null;
  light: THREE.Light | null;
  camera: THREE.PerspectiveCamera | null;
  gizmo: THREE.Object3D | null;
}

const GIZMO_COLOR = 0xffd34d;
const CAMERA_GIZMO_COLOR = 0x9d8cff;

function disposeObject(root: THREE.Object3D): void {
  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    const mat = mesh.material as THREE.Material | THREE.Material[] | undefined;
    if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
    else if (mat) mat.dispose();
  });
}

function makeGizmo(kind: 'directional' | 'point' | 'camera'): THREE.Group {
  const group = new THREE.Group();
  group.name = 'gizmo';
  if (kind === 'camera') {
    const mat = new THREE.MeshBasicMaterial({ color: CAMERA_GIZMO_COLOR });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.35, 0.4), mat);
    const lensGeo = new THREE.ConeGeometry(0.22, 0.35, 4);
    lensGeo.rotateX(-Math.PI / 2); // cone tip points along -Z (the camera's view direction)
    const lens = new THREE.Mesh(lensGeo, mat.clone());
    lens.position.z = -0.35;
    group.add(body, lens);
    return group;
  }
  const mat = new THREE.MeshBasicMaterial({ color: GIZMO_COLOR });
  if (kind === 'point') {
    group.add(new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), mat));
  } else {
    group.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.22), mat));
    group.add(
      new THREE.ArrowHelper(
        new THREE.Vector3(0, 0, -1),
        new THREE.Vector3(0, 0, 0),
        1.4,
        GIZMO_COLOR,
        0.3,
        0.16,
      ),
    );
  }
  return group;
}

/**
 * Builds and incrementally updates Three.js objects from scene data.
 * Used by both the editor viewport and the preview runtime so they always
 * render the same thing.
 */
export class SceneSync {
  /** Add this group to a Three.js scene. */
  readonly root = new THREE.Group();

  private readonly entries = new Map<string, Entry>();

  private readonly geometries: Record<PrimitiveType, THREE.BufferGeometry> = {
    cube: new THREE.BoxGeometry(1, 1, 1),
    sphere: new THREE.SphereGeometry(0.5, 32, 20),
    plane: new THREE.PlaneGeometry(10, 10),
    cylinder: new THREE.CylinderGeometry(0.5, 0.5, 1, 32),
    cone: new THREE.ConeGeometry(0.5, 1, 32),
  };

  constructor() {
    this.root.name = 'SceneContent';
  }

  getObject(nodeId: string): THREE.Object3D | undefined {
    return this.entries.get(nodeId)?.root;
  }

  /** The Three.js camera of the first visible camera node, if the scene has one. */
  getSceneCamera(nodes: readonly SceneNode[]): THREE.PerspectiveCamera | undefined {
    for (const node of nodes) {
      if (node.type === 'camera' && node.visible) {
        const cam = this.entries.get(node.id)?.camera;
        if (cam) return cam;
      }
    }
    return undefined;
  }

  /**
   * Brings the Three.js objects in line with `nodes`.
   * `skipTransformId` leaves one object's transform alone (used while the
   * user is dragging it with the transform gizmo).
   */
  apply(
    nodes: readonly SceneNode[],
    materials: ReadonlyMap<string, MaterialDef>,
    resources: SceneResources,
    options: SyncOptions,
    skipTransformId: string | null = null,
  ): void {
    const seen = new Set<string>();
    for (const node of nodes) {
      seen.add(node.id);
      const signature = this.signatureOf(node, resources);
      let entry = this.entries.get(node.id);
      if (entry && entry.signature !== signature) {
        this.removeEntry(node.id, entry);
        entry = undefined;
      }
      if (!entry) {
        entry = this.createEntry(node, signature, resources);
        this.entries.set(node.id, entry);
        this.root.add(entry.root);
      }
      this.updateEntry(entry, node, materials, resources, options, node.id === skipTransformId);
    }
    for (const [id, entry] of [...this.entries]) {
      if (!seen.has(id)) this.removeEntry(id, entry);
    }
  }

  dispose(): void {
    for (const [id, entry] of [...this.entries]) this.removeEntry(id, entry);
    Object.values(this.geometries).forEach((g) => g.dispose());
    this.root.removeFromParent();
  }

  // ---------------------------------------------------------------------------

  private signatureOf(node: SceneNode, resources: SceneResources): string {
    const modelReady =
      node.type === 'model' && node.assetId && resources.getModel(node.assetId) ? '1' : '0';
    return `${node.type}|${node.assetId ?? ''}|${modelReady}`;
  }

  private createEntry(node: SceneNode, signature: string, resources: SceneResources): Entry {
    const entry: Entry = {
      kind: 'mesh',
      root: new THREE.Group(),
      signature,
      material: null,
      light: null,
      camera: null,
      gizmo: null,
    };

    if ((MESH_PRIMITIVES as readonly string[]).includes(node.type)) {
      const material = createStandardMaterial();
      const mesh = new THREE.Mesh(this.geometries[node.type as PrimitiveType], material);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      entry.kind = 'mesh';
      entry.root = mesh;
      entry.material = material;
    } else if (node.type === 'directionalLight') {
      const group = new THREE.Group();
      const light = new THREE.DirectionalLight(0xffffff, 1);
      // The light shines along the group's local -Z axis, so rotating the node aims it.
      light.position.set(0, 0, 0);
      light.target.position.set(0, 0, -1);
      light.shadow.mapSize.set(1024, 1024);
      light.shadow.bias = -0.0005;
      const cam = light.shadow.camera;
      cam.left = -15;
      cam.right = 15;
      cam.top = 15;
      cam.bottom = -15;
      cam.near = 0.5;
      cam.far = 60;
      group.add(light, light.target);
      const gizmo = makeGizmo('directional');
      group.add(gizmo);
      entry.kind = 'directional';
      entry.root = group;
      entry.light = light;
      entry.gizmo = gizmo;
    } else if (node.type === 'pointLight') {
      const group = new THREE.Group();
      const light = new THREE.PointLight(0xffffff, 1, 0, 2);
      group.add(light);
      const gizmo = makeGizmo('point');
      group.add(gizmo);
      entry.kind = 'point';
      entry.root = group;
      entry.light = light;
      entry.gizmo = gizmo;
    } else if (node.type === 'camera') {
      const group = new THREE.Group();
      const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 200);
      group.add(camera);
      const gizmo = makeGizmo('camera');
      group.add(gizmo);
      entry.kind = 'camera';
      entry.root = group;
      entry.camera = camera;
      entry.gizmo = gizmo;
    } else {
      // Imported model. Until the asset has loaded this is an empty group.
      const group = new THREE.Group();
      const source = node.assetId ? resources.getModel(node.assetId) : undefined;
      if (source) {
        const clone = source.clone(true);
        clone.traverse((child) => {
          const mesh = child as THREE.Mesh;
          if (mesh.isMesh) {
            mesh.castShadow = true;
            mesh.receiveShadow = true;
          }
        });
        group.add(clone);
      }
      entry.kind = 'model';
      entry.root = group;
    }

    entry.root.userData.nodeId = node.id;
    return entry;
  }

  private updateEntry(
    entry: Entry,
    node: SceneNode,
    materials: ReadonlyMap<string, MaterialDef>,
    resources: SceneResources,
    options: SyncOptions,
    skipTransform: boolean,
  ): void {
    const obj = entry.root;
    obj.name = node.name;
    obj.visible = node.visible;

    if (!skipTransform) {
      obj.position.set(node.position[0], node.position[1], node.position[2]);
      obj.rotation.set(
        degToRad(node.rotation[0]),
        degToRad(node.rotation[1]),
        degToRad(node.rotation[2]),
      );
      obj.scale.set(node.scale[0], node.scale[1], node.scale[2]);
    }

    if (entry.gizmo) entry.gizmo.visible = options.editorGizmos;

    if (entry.material) {
      const def = node.materialId ? materials.get(node.materialId) : undefined;
      applyMaterialDef(entry.material, def, resources, node.type === 'plane');
    }

    if (entry.light && node.light) {
      entry.light.color.set(node.light.color);
      entry.light.intensity = node.light.intensity;
      if (entry.light instanceof THREE.PointLight) {
        entry.light.distance = node.light.distance;
      }
      // Shadows are only enabled for the directional light to keep phones fast.
      entry.light.castShadow = options.shadows && entry.light instanceof THREE.DirectionalLight;
    }

    if (entry.camera && node.camera) {
      const cam = entry.camera;
      if (cam.fov !== node.camera.fov || cam.near !== node.camera.near || cam.far !== node.camera.far) {
        cam.fov = node.camera.fov;
        cam.near = node.camera.near;
        cam.far = node.camera.far;
        cam.updateProjectionMatrix();
      }
    }
  }

  private removeEntry(id: string, entry: Entry): void {
    entry.root.removeFromParent();
    if (entry.kind === 'mesh') {
      entry.material?.dispose();
    } else if (entry.kind === 'model') {
      // Geometry and materials are shared with the cached source model: do not dispose.
    } else {
      if (entry.light instanceof THREE.DirectionalLight) entry.light.shadow.dispose();
      if (entry.gizmo) disposeObject(entry.gizmo);
    }
    this.entries.delete(id);
  }
}
