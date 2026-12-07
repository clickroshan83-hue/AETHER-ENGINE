import { clamp } from '@aether/shared';
import {
  NODE_TYPES,
  PROJECT_FORMAT_VERSION,
  isLight,
  isPrimitive,
  type AssetFormat,
  type AssetKind,
  type AssetRef,
  type CameraProps,
  type LightProps,
  type MaterialDef,
  type NodeType,
  type Project,
  type SceneData,
  type SceneNode,
  type Vec3,
} from './types';

export class ProjectFormatError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ProjectFormatError';
  }
}

type Obj = Record<string, unknown>;

function fail(path: string, message: string): never {
  throw new ProjectFormatError(`${path}: ${message}`);
}

function asObj(value: unknown, path: string): Obj {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return fail(path, 'expected an object');
  }
  return value as Obj;
}

function asArr(value: unknown, path: string): unknown[] {
  if (!Array.isArray(value)) return fail(path, 'expected an array');
  return value;
}

function asStr(value: unknown, path: string): string {
  if (typeof value !== 'string') return fail(path, 'expected a string');
  return value;
}

function asNullableStr(value: unknown, path: string): string | null {
  if (value === null || value === undefined) return null;
  return asStr(value, path);
}

function asNum(value: unknown, path: string, min = -1e9, max = 1e9): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fail(path, 'expected a finite number');
  }
  return clamp(value, min, max);
}

function asBool(value: unknown, path: string): boolean {
  if (typeof value !== 'boolean') return fail(path, 'expected true or false');
  return value;
}

function asColor(value: unknown, path: string): string {
  const s = asStr(value, path);
  if (!/^#[0-9a-fA-F]{6}$/.test(s)) return fail(path, 'expected a #rrggbb colour');
  return s.toLowerCase();
}

function asVec3(value: unknown, path: string): Vec3 {
  const arr = asArr(value, path);
  if (arr.length !== 3) return fail(path, 'expected 3 numbers');
  return [asNum(arr[0], `${path}[0]`), asNum(arr[1], `${path}[1]`), asNum(arr[2], `${path}[2]`)];
}

function parseLight(value: unknown, path: string): LightProps | null {
  if (value === null || value === undefined) return null;
  const o = asObj(value, path);
  return {
    color: asColor(o.color, `${path}.color`),
    intensity: asNum(o.intensity, `${path}.intensity`, 0, 100000),
    distance: asNum(o.distance, `${path}.distance`, 0, 1e6),
  };
}

function parseCamera(value: unknown, path: string): CameraProps | null {
  if (value === null || value === undefined) return null;
  const o = asObj(value, path);
  return {
    fov: asNum(o.fov, `${path}.fov`, 1, 170),
    near: asNum(o.near, `${path}.near`, 0.001, 1e5),
    far: asNum(o.far, `${path}.far`, 0.01, 1e6),
  };
}

function parseNode(value: unknown, path: string): SceneNode {
  const o = asObj(value, path);
  const typeName = asStr(o.type, `${path}.type`);
  if (!(NODE_TYPES as readonly string[]).includes(typeName)) {
    return fail(`${path}.type`, `unknown object type "${typeName}"`);
  }
  const type = typeName as NodeType;
  const node: SceneNode = {
    id: asStr(o.id, `${path}.id`),
    name: asStr(o.name, `${path}.name`),
    type,
    visible: asBool(o.visible, `${path}.visible`),
    position: asVec3(o.position, `${path}.position`),
    rotation: asVec3(o.rotation, `${path}.rotation`),
    scale: asVec3(o.scale, `${path}.scale`),
    materialId: asNullableStr(o.materialId, `${path}.materialId`),
    assetId: asNullableStr(o.assetId, `${path}.assetId`),
    light: parseLight(o.light, `${path}.light`),
    camera: parseCamera(o.camera, `${path}.camera`),
  };
  if (isPrimitive(type) && !node.materialId) fail(path, 'mesh objects need a materialId');
  if (isLight(type) && !node.light) fail(path, 'light objects need light properties');
  if (type === 'camera' && !node.camera) fail(path, 'camera objects need camera properties');
  if (type === 'model' && !node.assetId) fail(path, 'model objects need an assetId');
  return node;
}

function parseMaterial(value: unknown, path: string): MaterialDef {
  const o = asObj(value, path);
  return {
    id: asStr(o.id, `${path}.id`),
    name: asStr(o.name, `${path}.name`),
    color: asColor(o.color, `${path}.color`),
    roughness: asNum(o.roughness, `${path}.roughness`, 0, 1),
    metalness: asNum(o.metalness, `${path}.metalness`, 0, 1),
    textureAssetId: asNullableStr(o.textureAssetId, `${path}.textureAssetId`),
  };
}

const FORMAT_KIND: Record<string, AssetKind> = {
  glb: 'model',
  gltf: 'model',
  png: 'texture',
  jpg: 'texture',
  webp: 'texture',
};

function parseAsset(value: unknown, path: string): AssetRef {
  const o = asObj(value, path);
  const format = asStr(o.format, `${path}.format`);
  const kind = FORMAT_KIND[format];
  if (!kind) return fail(`${path}.format`, `unsupported asset format "${format}"`);
  return {
    id: asStr(o.id, `${path}.id`),
    name: asStr(o.name, `${path}.name`),
    kind,
    format: format as AssetFormat,
    mime: asStr(o.mime, `${path}.mime`),
    size: asNum(o.size, `${path}.size`, 0, 1e12),
    addedAt: asStr(o.addedAt, `${path}.addedAt`),
  };
}

function parseScene(value: unknown, path: string): SceneData {
  const o = asObj(value, path);
  return {
    id: asStr(o.id, `${path}.id`),
    name: asStr(o.name, `${path}.name`),
    nodes: asArr(o.nodes, `${path}.nodes`).map((n, i) => parseNode(n, `${path}.nodes[${i}]`)),
  };
}

function assertUnique(ids: string[], path: string): void {
  const seen = new Set<string>();
  for (const id of ids) {
    if (seen.has(id)) fail(path, `duplicate id "${id}"`);
    seen.add(id);
  }
}

/** Validates a project of the CURRENT format version and returns a clean copy. */
export function validateProject(raw: unknown): Project {
  const o = asObj(raw, 'project');
  const meta = asObj(o.meta, 'project.meta');
  const settings = asObj(o.settings, 'project.settings');

  const materials = asArr(o.materials, 'project.materials').map((m, i) =>
    parseMaterial(m, `project.materials[${i}]`),
  );
  const assets = asArr(o.assets, 'project.assets').map((a, i) =>
    parseAsset(a, `project.assets[${i}]`),
  );
  const scenes = asArr(o.scenes, 'project.scenes').map((s, i) =>
    parseScene(s, `project.scenes[${i}]`),
  );
  if (scenes.length === 0) fail('project.scenes', 'a project needs at least one scene');

  assertUnique(
    materials.map((m) => m.id),
    'project.materials',
  );
  assertUnique(
    assets.map((a) => a.id),
    'project.assets',
  );
  assertUnique(
    scenes.map((s) => s.id),
    'project.scenes',
  );
  assertUnique(
    scenes.flatMap((s) => s.nodes.map((n) => n.id)),
    'project.scenes[*].nodes',
  );

  const materialIds = new Set(materials.map((m) => m.id));
  const assetIds = new Set(assets.map((a) => a.id));
  for (const scene of scenes) {
    for (const node of scene.nodes) {
      if (node.materialId && !materialIds.has(node.materialId)) {
        fail(`scene "${scene.name}" object "${node.name}"`, 'references a missing material');
      }
      if (node.assetId && !assetIds.has(node.assetId)) {
        fail(`scene "${scene.name}" object "${node.name}"`, 'references a missing asset');
      }
    }
  }
  for (const material of materials) {
    if (material.textureAssetId && !assetIds.has(material.textureAssetId)) {
      fail(`material "${material.name}"`, 'references a missing texture asset');
    }
  }

  const activeSceneId = asStr(o.activeSceneId, 'project.activeSceneId');
  const active = scenes.some((s) => s.id === activeSceneId) ? activeSceneId : scenes[0].id;

  return {
    formatVersion: PROJECT_FORMAT_VERSION,
    id: asStr(o.id, 'project.id'),
    meta: {
      name: asStr(meta.name, 'project.meta.name'),
      description: asStr(meta.description, 'project.meta.description'),
      createdAt: asStr(meta.createdAt, 'project.meta.createdAt'),
      updatedAt: asStr(meta.updatedAt, 'project.meta.updatedAt'),
      engineVersion: asStr(meta.engineVersion, 'project.meta.engineVersion'),
    },
    settings: {
      backgroundColor: asColor(settings.backgroundColor, 'project.settings.backgroundColor'),
      showGrid: asBool(settings.showGrid, 'project.settings.showGrid'),
      showAxes: asBool(settings.showAxes, 'project.settings.showAxes'),
      ambientIntensity: asNum(settings.ambientIntensity, 'project.settings.ambientIntensity', 0, 10),
    },
    materials,
    assets,
    scenes,
    activeSceneId: active,
  };
}

/**
 * Step functions that upgrade a project from version N to N+1.
 * Format version 1 is the first release, so the table is empty. Add an entry
 * keyed by the OLD version whenever the format changes, e.g.
 *   MIGRATIONS[1] = (p) => ({ ...p, formatVersion: 2, newField: 'default' })
 */
const MIGRATIONS: Record<number, (project: Obj) => Obj> = {};

/** Upgrades any supported project version to the current one and validates it. */
export function migrateProject(raw: unknown): Project {
  const obj = asObj(raw, 'project');
  const version = obj.formatVersion;
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) {
    return fail('project.formatVersion', 'missing or invalid');
  }
  if (version > PROJECT_FORMAT_VERSION) {
    throw new ProjectFormatError(
      `This project uses format version ${version}, but this build of AETHER ENGINE only supports up to version ${PROJECT_FORMAT_VERSION}. Update the editor to open it.`,
    );
  }
  let current: Obj = obj;
  while ((current.formatVersion as number) < PROJECT_FORMAT_VERSION) {
    const from = current.formatVersion as number;
    const step = MIGRATIONS[from];
    if (!step) throw new ProjectFormatError(`No migration available from format version ${from}.`);
    current = step(current);
  }
  return validateProject(current);
}
