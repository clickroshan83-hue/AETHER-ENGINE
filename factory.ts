import { APP_VERSION, createId } from '@aether/shared';
import {
  PROJECT_FORMAT_VERSION,
  isPrimitive,
  type CameraProps,
  type LightProps,
  type MaterialDef,
  type NodeType,
  type Project,
  type ProjectSummary,
  type SceneData,
  type SceneNode,
  type Vec3,
} from './types';

export type ProjectTemplate = 'empty' | 'starter';

const DEFAULT_LABELS: Record<NodeType, string> = {
  cube: 'Cube',
  sphere: 'Sphere',
  plane: 'Plane',
  cylinder: 'Cylinder',
  cone: 'Cone',
  directionalLight: 'Directional Light',
  pointLight: 'Point Light',
  camera: 'Camera',
  model: 'Model',
};

const PRIMITIVE_COLORS: Record<string, string> = {
  cube: '#8b7cff',
  sphere: '#4aa8ff',
  plane: '#3a3f58',
  cylinder: '#ffb86b',
  cone: '#ff7aa8',
};

export function nodeTypeLabel(type: NodeType): string {
  return DEFAULT_LABELS[type];
}

/** Returns `base`, or `base 2`, `base 3`... so that the result is not in `existing`. */
export function uniqueName(base: string, existing: readonly string[]): string {
  const taken = new Set(existing);
  const stem = base.replace(/ \d+$/, '').trim() || base;
  if (!taken.has(base) && base === stem) return base;
  if (!taken.has(stem)) return stem;
  let n = 2;
  while (taken.has(`${stem} ${n}`)) n += 1;
  return `${stem} ${n}`;
}

export interface NodeDraft {
  node: SceneNode;
  /** New material to add to the project (primitive meshes only). */
  material: MaterialDef | null;
}

export interface NodeDraftOptions {
  assetId?: string;
  name?: string;
}

/** Builds a new node (and its material, if needed) with sensible defaults. */
export function createNodeDraft(
  type: NodeType,
  existingNames: readonly string[],
  options: NodeDraftOptions = {},
): NodeDraft {
  const name = uniqueName(options.name?.trim() || DEFAULT_LABELS[type], existingNames);
  let position: Vec3 = [0, 0.5, 0];
  let rotation: Vec3 = [0, 0, 0];
  let light: LightProps | null = null;
  let camera: CameraProps | null = null;
  let material: MaterialDef | null = null;

  switch (type) {
    case 'plane':
      position = [0, 0, 0];
      rotation = [-90, 0, 0];
      break;
    case 'directionalLight':
      // Points from (4, 6, 3) towards the origin.
      position = [4, 6, 3];
      rotation = [-63.4, 30.8, 0];
      light = { color: '#ffffff', intensity: 2.5, distance: 0 };
      break;
    case 'pointLight':
      position = [0, 3, 2];
      light = { color: '#ffffff', intensity: 30, distance: 0 };
      break;
    case 'camera':
      position = [0, 2.5, 7];
      rotation = [-16, 0, 0];
      camera = { fov: 60, near: 0.1, far: 200 };
      break;
    case 'model':
      position = [0, 0, 0];
      break;
    default:
      break;
  }

  if (isPrimitive(type)) {
    material = {
      id: createId('mat'),
      name: `${name} Material`,
      color: PRIMITIVE_COLORS[type] ?? '#9aa0c0',
      roughness: type === 'plane' ? 0.9 : 0.5,
      metalness: type === 'plane' ? 0 : 0.1,
      textureAssetId: null,
    };
  }

  return {
    node: {
      id: createId('obj'),
      name,
      type,
      visible: true,
      position,
      rotation,
      scale: [1, 1, 1],
      materialId: material?.id ?? null,
      assetId: type === 'model' ? (options.assetId ?? null) : null,
      light,
      camera,
    },
    material,
  };
}

/** Duplicates a node (and clones its material) with a unique name and a small offset. */
export function cloneNodeDraft(
  source: SceneNode,
  sourceMaterial: MaterialDef | undefined,
  existingNames: readonly string[],
): NodeDraft {
  const name = uniqueName(source.name, existingNames);
  const material: MaterialDef | null = sourceMaterial
    ? { ...sourceMaterial, id: createId('mat'), name: `${name} Material` }
    : null;
  const node: SceneNode = {
    ...source,
    id: createId('obj'),
    name,
    position: [source.position[0] + 0.6, source.position[1], source.position[2] + 0.6],
    rotation: [...source.rotation],
    scale: [...source.scale],
    materialId: material?.id ?? null,
    light: source.light ? { ...source.light } : null,
    camera: source.camera ? { ...source.camera } : null,
  };
  return { node, material };
}

export function createScene(name: string): SceneData {
  return { id: createId('scene'), name, nodes: [] };
}

export interface CreateProjectOptions {
  name: string;
  description?: string;
  template?: ProjectTemplate;
}

export function createProject(options: CreateProjectOptions): Project {
  const now = new Date().toISOString();
  const scene = createScene('Main Scene');
  const project: Project = {
    formatVersion: PROJECT_FORMAT_VERSION,
    id: createId('proj'),
    meta: {
      name: options.name.trim() || 'Untitled Project',
      description: options.description?.trim() ?? '',
      createdAt: now,
      updatedAt: now,
      engineVersion: APP_VERSION,
    },
    settings: {
      backgroundColor: '#12131a',
      showGrid: true,
      showAxes: true,
      ambientIntensity: 0.35,
    },
    materials: [],
    assets: [],
    scenes: [scene],
    activeSceneId: scene.id,
  };

  if (options.template === 'starter') {
    const types: NodeType[] = ['plane', 'cube', 'directionalLight', 'camera'];
    for (const type of types) {
      const names = scene.nodes.map((n) => n.name);
      const draft = createNodeDraft(type, names, type === 'plane' ? { name: 'Ground' } : {});
      scene.nodes.push(draft.node);
      if (draft.material) project.materials.push(draft.material);
    }
  }
  return project;
}

export function summarizeProject(project: Project): ProjectSummary {
  return {
    id: project.id,
    name: project.meta.name,
    description: project.meta.description,
    createdAt: project.meta.createdAt,
    updatedAt: project.meta.updatedAt,
    sceneCount: project.scenes.length,
    objectCount: project.scenes.reduce((sum, s) => sum + s.nodes.length, 0),
  };
}
