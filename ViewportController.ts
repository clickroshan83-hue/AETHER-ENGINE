import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';
import { SceneSync, type SceneResources } from '@aether/engine';
import { degToRad, radToDeg, roundTo } from '@aether/shared';
import type { MaterialDef, SceneNode, Vec3 } from '@aether/project-format';

export type TransformMode = 'translate' | 'rotate' | 'scale';

export interface ViewportSettings {
  shadows: boolean;
  pixelRatioCap: number;
  snapEnabled: boolean;
  translateStep: number;
  rotateStep: number;
  scaleStep: number;
  showGrid: boolean;
  showAxes: boolean;
  backgroundColor: string;
  ambientIntensity: number;
}

export interface ObjectTransform {
  position: Vec3;
  rotation: Vec3;
  scale: Vec3;
}

export interface ViewportCallbacks {
  onSelect: (id: string | null) => void;
  /** Called continuously while the user drags a transform gizmo. */
  onTransform: (id: string, transform: ObjectTransform) => void;
}

export interface CameraState {
  position: Vec3;
  target: Vec3;
}

export const DEFAULT_CAMERA: CameraState = { position: [6, 5, 8], target: [0, 0.5, 0] };

type Listener = (event: unknown) => void;

/** Typed-loosely event subscription for Three.js controls (their event typings vary by version). */
function listen(target: unknown, type: string, fn: Listener): void {
  (target as { addEventListener: (t: string, l: Listener) => void }).addEventListener(type, fn);
}

function isEffectivelyVisible(object: THREE.Object3D): boolean {
  let current: THREE.Object3D | null = object;
  while (current) {
    if (!current.visible) return false;
    current = current.parent;
  }
  return true;
}

function findNodeId(object: THREE.Object3D): string | null {
  let current: THREE.Object3D | null = object;
  while (current) {
    const id = current.userData.nodeId as string | undefined;
    if (id) return id;
    current = current.parent;
  }
  return null;
}

/**
 * Owns the editor's WebGL viewport: renderer, camera, orbit/pan/zoom controls,
 * the transform gizmo, grid, axes and object picking. It is framework-agnostic;
 * the React `Viewport` component feeds it data and receives callbacks.
 */
export class ViewportController {
  private readonly callbacks: ViewportCallbacks;
  private readonly container: HTMLElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(55, 1, 0.05, 500);
  private readonly orbit: OrbitControls;
  private readonly transform: TransformControls;
  private readonly sceneSync = new SceneSync();
  private readonly grid = new THREE.GridHelper(60, 60, 0x4a4f72, 0x262a3d);
  private readonly axes = new THREE.AxesHelper(3);
  private readonly ambient = new THREE.HemisphereLight(0xffffff, 0x3b3f5c, 0.35);
  private readonly selectionBox = new THREE.Box3Helper(new THREE.Box3(), new THREE.Color(0x9d8cff));
  private readonly raycaster = new THREE.Raycaster();
  private readonly resizeObserver: ResizeObserver;

  private settings: ViewportSettings;
  private selectedId: string | null = null;
  private raf = 0;
  private dirty = true;
  private disposed = false;

  private readonly activePointers = new Set<number>();
  private pointerDown: { x: number; y: number; time: number; onGizmo: boolean; valid: boolean } | null =
    null;

  constructor(container: HTMLElement, callbacks: ViewportCallbacks, settings: ViewportSettings) {
    this.container = container;
    this.callbacks = callbacks;
    this.settings = settings;

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const canvas = this.renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.touchAction = 'none';
    container.appendChild(canvas);

    this.camera.position.fromArray(DEFAULT_CAMERA.position);

    this.scene.add(this.ambient, this.grid, this.axes, this.sceneSync.root);
    this.selectionBox.visible = false;
    this.scene.add(this.selectionBox);

    // Orbit (rotate), dolly (zoom) and pan. Touch: one finger rotates, two fingers pinch-zoom and pan.
    this.orbit = new OrbitControls(this.camera, canvas);
    this.orbit.enableDamping = true;
    this.orbit.dampingFactor = 0.1;
    this.orbit.screenSpacePanning = true;
    this.orbit.minDistance = 0.5;
    this.orbit.maxDistance = 200;
    this.orbit.target.fromArray(DEFAULT_CAMERA.target);
    this.orbit.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
    listen(this.orbit, 'change', () => {
      this.dirty = true;
    });
    this.orbit.update();

    this.transform = new TransformControls(this.camera, canvas);
    this.transform.setSize(1.2); // slightly larger handles for touch
    this.scene.add(this.transform);
    listen(this.transform, 'dragging-changed', (event) => {
      this.orbit.enabled = !(event as { value: boolean }).value;
    });
    listen(this.transform, 'objectChange', () => this.emitTransform());
    listen(this.transform, 'change', () => {
      this.dirty = true;
    });

    canvas.addEventListener('pointerdown', this.onPointerDown);
    canvas.addEventListener('pointerup', this.onPointerUp);
    canvas.addEventListener('pointercancel', this.onPointerCancel);

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);

    this.applySettings();
    this.resize();
    this.raf = requestAnimationFrame(this.tick);
  }

  // --- public API ------------------------------------------------------------

  setSettings(settings: ViewportSettings): void {
    const shadowsChanged = settings.shadows !== this.settings.shadows;
    this.settings = settings;
    this.applySettings();
    if (shadowsChanged) {
      // Shader programs must be rebuilt when shadow rendering is switched on or off.
      this.sceneSync.root.traverse((o) => {
        const mat = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((m) => (m.needsUpdate = true));
        else if (mat) mat.needsUpdate = true;
      });
    }
  }

  /** Pushes the latest scene data into the viewport. */
  sync(
    nodes: readonly SceneNode[],
    materials: readonly MaterialDef[],
    resources: SceneResources,
    selectedId: string | null,
  ): void {
    this.selectedId = selectedId;
    const materialMap = new Map(materials.map((m) => [m.id, m] as const));
    this.sceneSync.apply(
      nodes,
      materialMap,
      resources,
      { editorGizmos: true, shadows: this.settings.shadows },
      // While dragging, the gizmo owns the object's transform.
      this.transform.dragging ? selectedId : null,
    );
    this.refreshAttachment();
    this.dirty = true;
  }

  setTransformMode(mode: TransformMode): void {
    this.transform.setMode(mode);
    this.dirty = true;
  }

  getCameraState(): CameraState {
    return {
      position: this.camera.position.toArray() as Vec3,
      target: this.orbit.target.toArray() as Vec3,
    };
  }

  setCameraState(state: CameraState): void {
    this.camera.position.fromArray(state.position);
    this.orbit.target.fromArray(state.target);
    this.orbit.update();
    this.dirty = true;
  }

  resetCamera(): void {
    this.setCameraState(DEFAULT_CAMERA);
  }

  /** Moves the orbit pivot to the selected object, keeping the viewing direction. */
  frameSelected(): boolean {
    const obj = this.selectedId ? this.sceneSync.getObject(this.selectedId) : undefined;
    if (!obj) return false;
    const box = new THREE.Box3().setFromObject(obj);
    const center = box.isEmpty() ? obj.getWorldPosition(new THREE.Vector3()) : box.getCenter(new THREE.Vector3());
    const size = box.isEmpty() ? 1 : Math.max(...box.getSize(new THREE.Vector3()).toArray());
    const direction = this.camera.position.clone().sub(this.orbit.target).normalize();
    const distance = Math.max(3, size * 2.2);
    this.orbit.target.copy(center);
    this.camera.position.copy(center).addScaledVector(direction, distance);
    this.orbit.update();
    this.dirty = true;
    return true;
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.resizeObserver.disconnect();
    const canvas = this.renderer.domElement;
    canvas.removeEventListener('pointerdown', this.onPointerDown);
    canvas.removeEventListener('pointerup', this.onPointerUp);
    canvas.removeEventListener('pointercancel', this.onPointerCancel);
    this.transform.detach();
    this.scene.remove(this.transform);
    this.transform.dispose();
    this.orbit.dispose();
    this.sceneSync.dispose();
    this.grid.geometry.dispose();
    (this.grid.material as THREE.Material).dispose();
    this.axes.geometry.dispose();
    (this.axes.material as THREE.Material).dispose();
    this.selectionBox.geometry.dispose();
    (this.selectionBox.material as THREE.Material).dispose();
    this.renderer.dispose();
    canvas.remove();
  }

  // --- internals -------------------------------------------------------------

  private applySettings(): void {
    const s = this.settings;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, s.pixelRatioCap));
    this.renderer.shadowMap.enabled = s.shadows;
    this.scene.background = new THREE.Color(s.backgroundColor);
    this.ambient.intensity = s.ambientIntensity;
    this.grid.visible = s.showGrid;
    this.axes.visible = s.showAxes;
    this.transform.setTranslationSnap(s.snapEnabled ? s.translateStep : null);
    this.transform.setRotationSnap(s.snapEnabled ? degToRad(s.rotateStep) : null);
    this.transform.setScaleSnap(s.snapEnabled ? s.scaleStep : null);
    this.resize();
    this.dirty = true;
  }

  private resize(): void {
    const { clientWidth: w, clientHeight: h } = this.container;
    if (w === 0 || h === 0) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.dirty = true;
  }

  private refreshAttachment(): void {
    const obj = this.selectedId ? this.sceneSync.getObject(this.selectedId) : undefined;
    if (obj && obj.visible) {
      if (this.transform.object !== obj) this.transform.attach(obj);
    } else if (this.transform.object) {
      this.transform.detach();
    }
  }

  private emitTransform(): void {
    const obj = this.transform.object;
    if (!obj) return;
    const id = obj.userData.nodeId as string | undefined;
    if (!id) return;
    this.callbacks.onTransform(id, {
      position: [roundTo(obj.position.x), roundTo(obj.position.y), roundTo(obj.position.z)],
      rotation: [
        roundTo(radToDeg(obj.rotation.x), 2),
        roundTo(radToDeg(obj.rotation.y), 2),
        roundTo(radToDeg(obj.rotation.z), 2),
      ],
      scale: [roundTo(obj.scale.x), roundTo(obj.scale.y), roundTo(obj.scale.z)],
    });
  }

  private updateSelectionBox(): void {
    const obj = this.selectedId ? this.sceneSync.getObject(this.selectedId) : undefined;
    if (!obj || !obj.visible) {
      this.selectionBox.visible = false;
      return;
    }
    this.selectionBox.box.setFromObject(obj);
    this.selectionBox.visible = !this.selectionBox.box.isEmpty();
  }

  private gizmoIsActive(): boolean {
    return (this.transform as unknown as { axis: string | null }).axis !== null;
  }

  private onPointerDown = (e: PointerEvent): void => {
    this.activePointers.add(e.pointerId);
    if (this.activePointers.size === 1) {
      this.pointerDown = {
        x: e.clientX,
        y: e.clientY,
        time: performance.now(),
        onGizmo: this.gizmoIsActive(),
        valid: true,
      };
    } else if (this.pointerDown) {
      this.pointerDown.valid = false; // multi-touch gesture, not a tap
    }
  };

  private onPointerUp = (e: PointerEvent): void => {
    this.activePointers.delete(e.pointerId);
    const down = this.pointerDown;
    if (this.activePointers.size > 0) return;
    this.pointerDown = null;
    if (!down || !down.valid || down.onGizmo) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    if (moved > 6 || performance.now() - down.time > 500) return; // a drag, not a tap
    this.pickAt(e.clientX, e.clientY);
  };

  private onPointerCancel = (e: PointerEvent): void => {
    this.activePointers.delete(e.pointerId);
    this.pointerDown = null;
  };

  private pickAt(clientX: number, clientY: number): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(ndc, this.camera);
    const hits = this.raycaster.intersectObjects(this.sceneSync.root.children, true);
    for (const hit of hits) {
      if (!isEffectivelyVisible(hit.object)) continue;
      const id = findNodeId(hit.object);
      if (id) {
        this.callbacks.onSelect(id);
        return;
      }
    }
    this.callbacks.onSelect(null);
  }

  private tick = (): void => {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this.tick);
    this.orbit.update(); // advances damping; fires 'change' (-> dirty) while moving
    if (this.dirty) {
      this.updateSelectionBox();
      this.renderer.render(this.scene, this.camera);
      this.dirty = false;
    }
  };
}
