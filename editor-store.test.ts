import { beforeEach, describe, expect, it } from 'vitest';
import { createProject, migrateProject, serializeProject, deserializeProject } from '@aether/project-format';
import { getActiveScene, useEditorStore } from '@/stores/editorStore';

const state = () => useEditorStore.getState();
const nodes = () => getActiveScene(state().project!).nodes;

beforeEach(() => {
  state().loadProject(createProject({ name: 'Test' }));
});

describe('editor store: objects', () => {
  it('adds every supported primitive, light and camera and selects the new object', () => {
    const types = ['cube', 'sphere', 'plane', 'cylinder', 'cone', 'directionalLight', 'pointLight', 'camera'] as const;
    for (const type of types) {
      const id = state().addNode(type);
      expect(id).not.toBeNull();
      expect(state().selectedId).toBe(id);
    }
    expect(nodes().map((n) => n.type)).toEqual([...types]);
    expect(state().dirty).toBe(true);
  });

  it('creates one material per mesh and none for lights', () => {
    state().addNode('cube');
    state().addNode('pointLight');
    expect(state().project!.materials).toHaveLength(1);
  });

  it('keeps names unique', () => {
    state().addNode('cube');
    state().addNode('cube');
    expect(nodes().map((n) => n.name)).toEqual(['Cube', 'Cube 2']);
  });

  it('renames, ignores empty names and de-duplicates', () => {
    const a = state().addNode('cube')!;
    const b = state().addNode('sphere')!;
    state().updateNode(a, { name: 'Hero' });
    expect(nodes().find((n) => n.id === a)?.name).toBe('Hero');
    state().updateNode(a, { name: '   ' });
    expect(nodes().find((n) => n.id === a)?.name).toBe('Hero');
    state().updateNode(b, { name: 'Hero' });
    expect(nodes().find((n) => n.id === b)?.name).toBe('Hero 2');
  });

  it('updates transform values', () => {
    const id = state().addNode('cube')!;
    state().updateNode(id, { position: [1, 2, 3], rotation: [10, 20, 30], scale: [2, 2, 2] });
    const n = nodes()[0];
    expect(n.position).toEqual([1, 2, 3]);
    expect(n.rotation).toEqual([10, 20, 30]);
    expect(n.scale).toEqual([2, 2, 2]);
  });

  it('updates material colour, roughness and metalness', () => {
    state().addNode('cube');
    const materialId = nodes()[0].materialId!;
    state().updateMaterial(materialId, { color: '#ff0000', roughness: 0.2, metalness: 0.9 });
    const m = state().project!.materials[0];
    expect([m.color, m.roughness, m.metalness]).toEqual(['#ff0000', 0.2, 0.9]);
  });

  it('updates light and camera properties', () => {
    const l = state().addNode('pointLight')!;
    state().updateLight(l, { intensity: 99, color: '#00ff00' });
    expect(nodes()[0].light).toMatchObject({ intensity: 99, color: '#00ff00' });
    const c = state().addNode('camera')!;
    state().updateCamera(c, { fov: 45 });
    expect(nodes()[1].camera?.fov).toBe(45);
  });

  it('toggles visibility', () => {
    const id = state().addNode('cube')!;
    state().toggleVisible(id);
    expect(nodes()[0].visible).toBe(false);
    state().toggleVisible(id);
    expect(nodes()[0].visible).toBe(true);
  });

  it('duplicates with its own material and selects the copy', () => {
    const id = state().addNode('cube')!;
    const copy = state().duplicateNode(id)!;
    expect(copy).not.toBe(id);
    expect(state().selectedId).toBe(copy);
    expect(nodes()).toHaveLength(2);
    expect(state().project!.materials).toHaveLength(2);
    const [a, b] = nodes();
    expect(a.materialId).not.toBe(b.materialId);
  });

  it('deletes an object, its material and clears the selection', () => {
    const id = state().addNode('cube')!;
    state().addNode('sphere');
    state().select(id);
    state().deleteNode(id);
    expect(nodes()).toHaveLength(1);
    expect(state().project!.materials).toHaveLength(1);
    expect(state().selectedId).toBeNull();
  });
});

describe('editor store: scenes, assets, saving', () => {
  it('adds and switches scenes', () => {
    state().addNode('cube');
    const firstScene = state().project!.activeSceneId;
    const second = state().addScene()!;
    expect(state().project!.activeSceneId).toBe(second);
    expect(nodes()).toHaveLength(0);
    state().switchScene(firstScene);
    expect(nodes()).toHaveLength(1);
  });

  it('refuses to remove an asset that is still in use', () => {
    const asset = {
      id: 'asset_1',
      name: 'robot.glb',
      kind: 'model' as const,
      format: 'glb' as const,
      mime: 'model/gltf-binary',
      size: 10,
      addedAt: new Date().toISOString(),
    };
    state().addAsset(asset);
    const nodeId = state().addModelNode('asset_1')!;
    const blocked = state().removeAsset('asset_1');
    expect(blocked.ok).toBe(false);
    state().deleteNode(nodeId);
    expect(state().removeAsset('asset_1').ok).toBe(true);
    expect(state().project!.assets).toHaveLength(0);
  });

  it('markSaved clears dirty only when nothing changed during the save', () => {
    state().addNode('cube');
    const saved = state().project!;
    state().markSaved(saved);
    expect(state().dirty).toBe(false);
    state().addNode('sphere');
    state().markSaved(saved); // stale snapshot
    expect(state().dirty).toBe(true);
  });

  it('save -> load preserves the whole scene', () => {
    const id = state().addNode('cube')!;
    state().updateNode(id, { position: [4, 5, 6], name: 'Saved Cube' });
    state().updateMaterial(nodes()[0].materialId!, { color: '#abcdef' });
    state().addNode('directionalLight');
    const before = state().project!;
    const text = serializeProject(before);
    state().closeProject();
    state().loadProject(deserializeProject(text));
    expect(state().project).toEqual(migrateProject(JSON.parse(text)));
    expect(nodes().map((n) => n.name)).toEqual(['Saved Cube', 'Directional Light']);
    expect(nodes()[0].position).toEqual([4, 5, 6]);
    expect(state().dirty).toBe(false);
  });
});
