import { describe, expect, it } from 'vitest';
import {
  PROJECT_FORMAT_VERSION,
  ProjectFormatError,
  cloneNodeDraft,
  createBundle,
  createNodeDraft,
  createProject,
  deserializeProject,
  migrateProject,
  parseBundle,
  serializeProject,
  summarizeProject,
  uniqueName,
} from '@aether/project-format';

describe('uniqueName', () => {
  it('keeps a free name', () => {
    expect(uniqueName('Cube', [])).toBe('Cube');
  });
  it('appends the next free number', () => {
    expect(uniqueName('Cube', ['Cube'])).toBe('Cube 2');
    expect(uniqueName('Cube', ['Cube', 'Cube 2'])).toBe('Cube 3');
  });
  it('does not stack numbers when duplicating a numbered name', () => {
    expect(uniqueName('Cube 2', ['Cube', 'Cube 2'])).toBe('Cube 3');
  });
});

describe('createProject', () => {
  it('creates an empty project with one scene', () => {
    const p = createProject({ name: '  Demo  ' });
    expect(p.meta.name).toBe('Demo');
    expect(p.formatVersion).toBe(PROJECT_FORMAT_VERSION);
    expect(p.scenes).toHaveLength(1);
    expect(p.scenes[0].nodes).toHaveLength(0);
    expect(p.activeSceneId).toBe(p.scenes[0].id);
  });
  it('starter template has ground, cube, light and camera with valid references', () => {
    const p = createProject({ name: 'S', template: 'starter' });
    const types = p.scenes[0].nodes.map((n) => n.type);
    expect(types).toEqual(['plane', 'cube', 'directionalLight', 'camera']);
    expect(p.materials).toHaveLength(2);
    expect(() => migrateProject(JSON.parse(JSON.stringify(p)))).not.toThrow();
  });
});

describe('node drafts', () => {
  it('gives meshes a material and lights light props', () => {
    const cube = createNodeDraft('cube', []);
    expect(cube.material).not.toBeNull();
    expect(cube.node.materialId).toBe(cube.material?.id);
    const light = createNodeDraft('pointLight', []);
    expect(light.material).toBeNull();
    expect(light.node.light?.intensity).toBeGreaterThan(0);
    const cam = createNodeDraft('camera', []);
    expect(cam.node.camera?.fov).toBe(60);
  });
  it('lays planes flat', () => {
    expect(createNodeDraft('plane', []).node.rotation).toEqual([-90, 0, 0]);
  });
  it('clones with a new id, unique name and its own material', () => {
    const original = createNodeDraft('sphere', []);
    const copy = cloneNodeDraft(original.node, original.material ?? undefined, [original.node.name]);
    expect(copy.node.id).not.toBe(original.node.id);
    expect(copy.node.name).toBe('Sphere 2');
    expect(copy.material?.id).not.toBe(original.material?.id);
    expect(copy.node.materialId).toBe(copy.material?.id);
  });
});

describe('serialization round trip', () => {
  it('preserves scene contents exactly', () => {
    const p = createProject({ name: 'Round trip', template: 'starter' });
    const cube = createNodeDraft('cone', p.scenes[0].nodes.map((n) => n.name));
    cube.node.position = [1.5, 2, -3];
    cube.node.rotation = [10, 20, 30];
    cube.node.scale = [2, 2, 2];
    p.scenes[0].nodes.push(cube.node);
    if (cube.material) {
      cube.material.color = '#112233';
      p.materials.push(cube.material);
    }
    const restored = deserializeProject(serializeProject(p));
    expect(restored).toEqual(p);
    const pretty = deserializeProject(serializeProject(p, true));
    expect(pretty).toEqual(p);
  });
  it('summarizes object and scene counts', () => {
    const p = createProject({ name: 'S', template: 'starter' });
    const s = summarizeProject(p);
    expect(s.objectCount).toBe(4);
    expect(s.sceneCount).toBe(1);
  });
});

describe('validation and migration', () => {
  it('rejects invalid JSON', () => {
    expect(() => deserializeProject('{nope')).toThrow(ProjectFormatError);
  });
  it('rejects a missing or newer format version', () => {
    const p = createProject({ name: 'V' });
    expect(() => migrateProject({ ...p, formatVersion: undefined })).toThrow(ProjectFormatError);
    expect(() => migrateProject({ ...p, formatVersion: PROJECT_FORMAT_VERSION + 1 })).toThrow(
      /newer|supports up to/,
    );
  });
  it('rejects dangling material references', () => {
    const p = createProject({ name: 'D', template: 'starter' });
    p.materials = [];
    expect(() => migrateProject(JSON.parse(JSON.stringify(p)))).toThrow(/missing material/);
  });
  it('rejects unknown object types', () => {
    const p = createProject({ name: 'T', template: 'starter' });
    const raw = JSON.parse(JSON.stringify(p));
    raw.scenes[0].nodes[0].type = 'dragon';
    expect(() => migrateProject(raw)).toThrow(/unknown object type/);
  });
  it('rejects non-finite numbers and bad colours', () => {
    const p = createProject({ name: 'N', template: 'starter' });
    const raw = JSON.parse(JSON.stringify(p));
    raw.scenes[0].nodes[1].position = [0, 'x', 0];
    expect(() => migrateProject(raw)).toThrow(ProjectFormatError);
    const raw2 = JSON.parse(JSON.stringify(p));
    raw2.materials[0].color = 'red';
    expect(() => migrateProject(raw2)).toThrow(/colour/);
  });
  it('rejects duplicate object ids', () => {
    const p = createProject({ name: 'Dup', template: 'starter' });
    const raw = JSON.parse(JSON.stringify(p));
    raw.scenes[0].nodes[1].id = raw.scenes[0].nodes[0].id;
    expect(() => migrateProject(raw)).toThrow(/duplicate id/);
  });
  it('falls back to the first scene when activeSceneId is unknown', () => {
    const p = createProject({ name: 'A' });
    const migrated = migrateProject({ ...p, activeSceneId: 'ghost' });
    expect(migrated.activeSceneId).toBe(p.scenes[0].id);
  });
});

describe('bundles', () => {
  it('round-trips a bundle with embedded assets', () => {
    const p = createProject({ name: 'B', template: 'starter' });
    const bundle = createBundle(p, { a1: { mime: 'image/png', data: 'AAAA' } });
    const parsed = parseBundle(JSON.stringify(bundle));
    expect(parsed.project).toEqual(p);
    expect(parsed.assets.a1.data).toBe('AAAA');
  });
  it('accepts a bare project file', () => {
    const p = createProject({ name: 'Bare' });
    const parsed = parseBundle(serializeProject(p));
    expect(parsed.project.id).toBe(p.id);
    expect(Object.keys(parsed.assets)).toHaveLength(0);
  });
  it('rejects garbage', () => {
    expect(() => parseBundle('[]')).toThrow(ProjectFormatError);
    expect(() => parseBundle('not json')).toThrow(ProjectFormatError);
  });
});
