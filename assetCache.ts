import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { SceneResources } from '@aether/engine';
import type { AssetRef } from '@aether/project-format';
import { getAsset } from '@/utils/storage';

/** Target size (in scene units) that imported models are scaled to fit. */
const MODEL_FIT_SIZE = 2;

/** Centers a loaded model on the origin, standing on the ground, scaled to ~2 units. */
function normalizeModel(source: THREE.Object3D): THREE.Object3D {
  const wrapper = new THREE.Group();
  const box = new THREE.Box3().setFromObject(source);
  if (!box.isEmpty()) {
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const largest = Math.max(size.x, size.y, size.z);
    const factor = largest > 0 ? MODEL_FIT_SIZE / largest : 1;
    source.scale.multiplyScalar(factor);
    source.position.set(-center.x * factor, -box.min.y * factor, -center.z * factor);
  }
  wrapper.add(source);
  return wrapper;
}

function parseGltf(loader: GLTFLoader, data: ArrayBuffer | string): Promise<GLTF> {
  return new Promise((resolve, reject) => loader.parse(data, '', resolve, reject));
}

/**
 * Keeps decoded models and textures in memory so every viewport (editor and
 * preview) can share them. Implements the engine's `SceneResources` interface.
 */
class AssetCache implements SceneResources {
  private readonly models = new Map<string, THREE.Object3D>();
  private readonly textures = new Map<string, THREE.Texture>();
  private readonly pending = new Set<string>();
  private readonly errors = new Map<string, string>();
  private readonly loader = new GLTFLoader();

  getModel(assetId: string): THREE.Object3D | undefined {
    return this.models.get(assetId);
  }

  getTexture(assetId: string): THREE.Texture | undefined {
    return this.textures.get(assetId);
  }

  getError(assetId: string): string | undefined {
    return this.errors.get(assetId);
  }

  isReady(assetId: string): boolean {
    return this.models.has(assetId) || this.textures.has(assetId);
  }

  /** Decodes one asset from raw bytes. Throws a readable error if decoding fails. */
  async load(ref: AssetRef, blob: Blob): Promise<void> {
    if (this.isReady(ref.id)) return;
    if (ref.kind === 'model') {
      const data = ref.format === 'gltf' ? await blob.text() : await blob.arrayBuffer();
      let gltf: GLTF;
      try {
        gltf = await parseGltf(this.loader, data);
      } catch (error) {
        throw new Error(
          `"${ref.name}" could not be decoded: ${error instanceof Error ? error.message : 'unknown error'}`,
        );
      }
      this.models.set(ref.id, normalizeModel(gltf.scene));
    } else {
      const url = URL.createObjectURL(blob);
      try {
        const texture = await new THREE.TextureLoader().loadAsync(url);
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.RepeatWrapping;
        this.textures.set(ref.id, texture);
      } catch {
        throw new Error(`"${ref.name}" could not be decoded as an image.`);
      } finally {
        URL.revokeObjectURL(url);
      }
    }
    this.errors.delete(ref.id);
  }

  /**
   * Loads every asset of a project that is not decoded yet, reading bytes from
   * browser storage. `onChange` fires after each asset finishes (or fails).
   */
  async ensureLoaded(
    projectId: string,
    refs: readonly AssetRef[],
    onChange: () => void,
    onError: (message: string) => void,
  ): Promise<void> {
    for (const ref of refs) {
      if (this.isReady(ref.id) || this.pending.has(ref.id) || this.errors.has(ref.id)) continue;
      this.pending.add(ref.id);
      try {
        const blob = await getAsset(projectId, ref.id);
        if (!blob) throw new Error(`"${ref.name}" is missing from local storage.`);
        await this.load(ref, blob);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        this.errors.set(ref.id, message);
        onError(message);
      } finally {
        this.pending.delete(ref.id);
        onChange();
      }
    }
  }

  drop(assetId: string): void {
    this.textures.get(assetId)?.dispose();
    this.textures.delete(assetId);
    this.models.delete(assetId);
    this.errors.delete(assetId);
  }

  /** Frees everything. Called when a project is closed. */
  clear(): void {
    this.textures.forEach((t) => t.dispose());
    this.textures.clear();
    this.models.forEach((m) =>
      m.traverse((child) => {
        const mesh = child as THREE.Mesh;
        mesh.geometry?.dispose();
        const mat = mesh.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
        else mat?.dispose();
      }),
    );
    this.models.clear();
    this.errors.clear();
  }
}

export const assetCache = new AssetCache();
