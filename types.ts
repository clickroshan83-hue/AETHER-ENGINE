/**
 * AETHER project data model (format version 1).
 *
 * Everything here is plain JSON-serializable data. Rotation values are stored
 * in DEGREES so that the file is easy to read and edit by hand.
 */

export const PROJECT_FORMAT_VERSION = 1;

export type Vec3 = [number, number, number];

export const MESH_PRIMITIVES = ['cube', 'sphere', 'plane', 'cylinder', 'cone'] as const;
export type PrimitiveType = (typeof MESH_PRIMITIVES)[number];

export const NODE_TYPES = [
  ...MESH_PRIMITIVES,
  'directionalLight',
  'pointLight',
  'camera',
  'model',
] as const;
export type NodeType = (typeof NODE_TYPES)[number];

export function isPrimitive(type: NodeType): type is PrimitiveType {
  return (MESH_PRIMITIVES as readonly string[]).includes(type);
}

export function isLight(type: NodeType): boolean {
  return type === 'directionalLight' || type === 'pointLight';
}

export interface LightProps {
  /** Hex colour such as `#ffffff`. */
  color: string;
  intensity: number;
  /** Point lights only: 0 means unlimited range. */
  distance: number;
}

export interface CameraProps {
  /** Vertical field of view in degrees. */
  fov: number;
  near: number;
  far: number;
}

export interface SceneNode {
  id: string;
  name: string;
  type: NodeType;
  visible: boolean;
  position: Vec3;
  /** Euler XYZ rotation in degrees. */
  rotation: Vec3;
  scale: Vec3;
  /** Primitive meshes reference a project material. Otherwise null. */
  materialId: string | null;
  /** Model nodes reference an imported asset. Otherwise null. */
  assetId: string | null;
  light: LightProps | null;
  camera: CameraProps | null;
}

export interface MaterialDef {
  id: string;
  name: string;
  color: string;
  roughness: number;
  metalness: number;
  /** Optional imported texture used as the colour map. */
  textureAssetId: string | null;
}

export type AssetKind = 'model' | 'texture';
export type AssetFormat = 'glb' | 'gltf' | 'png' | 'jpg' | 'webp';

/** Reference to an imported file. The bytes live in browser storage, not in this record. */
export interface AssetRef {
  id: string;
  name: string;
  kind: AssetKind;
  format: AssetFormat;
  mime: string;
  size: number;
  addedAt: string;
}

export interface SceneData {
  id: string;
  name: string;
  nodes: SceneNode[];
}

export interface ProjectSettings {
  backgroundColor: string;
  showGrid: boolean;
  showAxes: boolean;
  /** Intensity of the fill (hemisphere) light applied in editor and preview. */
  ambientIntensity: number;
}

export interface ProjectMeta {
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
  /** App version that last saved the project. */
  engineVersion: string;
}

export interface Project {
  formatVersion: number;
  id: string;
  meta: ProjectMeta;
  settings: ProjectSettings;
  materials: MaterialDef[];
  assets: AssetRef[];
  scenes: SceneData[];
  activeSceneId: string;
}

/** Lightweight description used by the dashboard. */
export interface ProjectSummary {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
  sceneCount: number;
  objectCount: number;
}
