import * as THREE from 'three';
import type { MaterialDef } from '@aether/project-format';

/** Supplies already-loaded textures to the engine (implemented by the host app). */
export interface TextureProvider {
  getTexture(assetId: string): THREE.Texture | undefined;
}

export function createStandardMaterial(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, metalness: 0.1 });
}

/** Copies a project material definition onto a Three.js material. */
export function applyMaterialDef(
  material: THREE.MeshStandardMaterial,
  def: MaterialDef | undefined,
  textures: TextureProvider,
  doubleSided: boolean,
): void {
  const side = doubleSided ? THREE.DoubleSide : THREE.FrontSide;
  if (material.side !== side) {
    material.side = side;
    material.needsUpdate = true;
  }
  if (!def) return;
  material.color.set(def.color);
  material.roughness = def.roughness;
  material.metalness = def.metalness;
  const map = def.textureAssetId ? (textures.getTexture(def.textureAssetId) ?? null) : null;
  if (material.map !== map) {
    material.map = map;
    material.needsUpdate = true;
  }
}
