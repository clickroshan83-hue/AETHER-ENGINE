import { create } from 'zustand';
import {
  cloneNodeDraft,
  createNodeDraft,
  createScene,
  uniqueName,
  type AssetRef,
  type CameraProps,
  type LightProps,
  type MaterialDef,
  type NodeType,
  type Project,
  type ProjectMeta,
  type ProjectSettings,
  type SceneData,
  type SceneNode,
} from '@aether/project-format';

export type TransformMode = 'translate' | 'rotate' | 'scale';
export type EditorMode = 'edit' | 'preview';

export type NodePatch = Partial<Pick<SceneNode, 'name' | 'visible' | 'position' | 'rotation' | 'scale'>>;
export type MaterialPatch = Partial<Omit<MaterialDef, 'id'>>;

export type RemoveAssetResult = { ok: true } | { ok: false; reason: string };

interface EditorState {
  project: Project | null;
  /** True when the in-memory project differs from what was last saved. */
  dirty: boolean;
  lastSavedAt: number | null;
  selectedId: string | null;
  transformMode: TransformMode;
  mode: EditorMode;
  /** Incremented whenever an imported asset finishes loading, to refresh the viewport. */
  assetRevision: number;

  loadProject: (project: Project) => void;
  closeProject: () => void;
  markSaved: (savedProject: Project) => void;
  bumpAssetRevision: () => void;

  select: (id: string | null) => void;
  setTransformMode: (mode: TransformMode) => void;
  setMode: (mode: EditorMode) => void;

  addNode: (type: Exclude<NodeType, 'model'>) => string | null;
  addModelNode: (assetId: string) => string | null;
  updateNode: (id: string, patch: NodePatch) => void;
  updateLight: (id: string, patch: Partial<LightProps>) => void;
  updateCamera: (id: string, patch: Partial<CameraProps>) => void;
  updateMaterial: (id: string, patch: MaterialPatch) => void;
  toggleVisible: (id: string) => void;
  deleteNode: (id: string) => void;
  duplicateNode: (id: string) => string | null;

  updateProjectMeta: (patch: Partial<Pick<ProjectMeta, 'name' | 'description'>>) => void;
  updateProjectSettings: (patch: Partial<ProjectSettings>) => void;

  addScene: () => string | null;
  switchScene: (sceneId: string) => void;

  addAsset: (asset: AssetRef) => void;
  removeAsset: (assetId: string) => RemoveAssetResult;
}

export function getActiveScene(project: Project): SceneData {
  return project.scenes.find((s) => s.id === project.activeSceneId) ?? project.scenes[0];
}

function touch(project: Project): Project {
  return { ...project, meta: { ...project.meta, updatedAt: new Date().toISOString() } };
}

/** Returns a copy of `project` where the active scene is replaced by `fn(scene)`. */
function withActiveScene(project: Project, fn: (scene: SceneData) => SceneData): Project {
  const activeId = getActiveScene(project).id;
  return touch({
    ...project,
    scenes: project.scenes.map((s) => (s.id === activeId ? fn(s) : s)),
  });
}

function mapNode(
  project: Project,
  id: string,
  fn: (node: SceneNode) => SceneNode,
): Project | null {
  const scene = getActiveScene(project);
  if (!scene.nodes.some((n) => n.id === id)) return null;
  return withActiveScene(project, (s) => ({
    ...s,
    nodes: s.nodes.map((n) => (n.id === id ? fn(n) : n)),
  }));
}

export const useEditorStore = create<EditorState>()((set, get) => ({
  project: null,
  dirty: false,
  lastSavedAt: null,
  selectedId: null,
  transformMode: 'translate',
  mode: 'edit',
  assetRevision: 0,

  loadProject: (project) =>
    set({
      project,
      dirty: false,
      lastSavedAt: Date.now(),
      selectedId: null,
      transformMode: 'translate',
      mode: 'edit',
    }),

  closeProject: () =>
    set({ project: null, dirty: false, lastSavedAt: null, selectedId: null, mode: 'edit' }),

  markSaved: (savedProject) => {
    // Only clear the dirty flag if nothing changed while the save was in flight.
    const unchanged = get().project === savedProject;
    set({ lastSavedAt: Date.now(), ...(unchanged ? { dirty: false } : {}) });
  },

  bumpAssetRevision: () => set((s) => ({ assetRevision: s.assetRevision + 1 })),

  select: (id) => set({ selectedId: id }),
  setTransformMode: (transformMode) => set({ transformMode }),
  setMode: (mode) => set({ mode }),

  addNode: (type) => {
    const project = get().project;
    if (!project) return null;
    const names = getActiveScene(project).nodes.map((n) => n.name);
    const draft = createNodeDraft(type, names);
    const next = withActiveScene(project, (s) => ({ ...s, nodes: [...s.nodes, draft.node] }));
    set({
      project: {
        ...next,
        materials: draft.material ? [...next.materials, draft.material] : next.materials,
      },
      selectedId: draft.node.id,
      dirty: true,
    });
    return draft.node.id;
  },

  addModelNode: (assetId) => {
    const project = get().project;
    if (!project) return null;
    const asset = project.assets.find((a) => a.id === assetId && a.kind === 'model');
    if (!asset) return null;
    const names = getActiveScene(project).nodes.map((n) => n.name);
    const baseName = asset.name.replace(/\.[^.]+$/, '');
    const draft = createNodeDraft('model', names, { assetId, name: baseName });
    set({
      project: withActiveScene(project, (s) => ({ ...s, nodes: [...s.nodes, draft.node] })),
      selectedId: draft.node.id,
      dirty: true,
    });
    return draft.node.id;
  },

  updateNode: (id, patch) => {
    const project = get().project;
    if (!project) return;
    const next = mapNode(project, id, (n) => {
      const merged = { ...n, ...patch };
      if (patch.name !== undefined) {
        const others = getActiveScene(project)
          .nodes.filter((o) => o.id !== id)
          .map((o) => o.name);
        const trimmed = patch.name.trim();
        merged.name = trimmed === '' ? n.name : others.includes(trimmed) ? uniqueName(trimmed, others) : trimmed;
      }
      return merged;
    });
    if (next) set({ project: next, dirty: true });
  },

  updateLight: (id, patch) => {
    const project = get().project;
    if (!project) return;
    const next = mapNode(project, id, (n) => (n.light ? { ...n, light: { ...n.light, ...patch } } : n));
    if (next) set({ project: next, dirty: true });
  },

  updateCamera: (id, patch) => {
    const project = get().project;
    if (!project) return;
    const next = mapNode(project, id, (n) =>
      n.camera ? { ...n, camera: { ...n.camera, ...patch } } : n,
    );
    if (next) set({ project: next, dirty: true });
  },

  updateMaterial: (id, patch) => {
    const project = get().project;
    if (!project || !project.materials.some((m) => m.id === id)) return;
    set({
      project: touch({
        ...project,
        materials: project.materials.map((m) => (m.id === id ? { ...m, ...patch } : m)),
      }),
      dirty: true,
    });
  },

  toggleVisible: (id) => {
    const project = get().project;
    if (!project) return;
    const node = getActiveScene(project).nodes.find((n) => n.id === id);
    if (node) get().updateNode(id, { visible: !node.visible });
  },

  deleteNode: (id) => {
    const project = get().project;
    if (!project) return;
    const scene = getActiveScene(project);
    const node = scene.nodes.find((n) => n.id === id);
    if (!node) return;
    const next = withActiveScene(project, (s) => ({ ...s, nodes: s.nodes.filter((n) => n.id !== id) }));
    // Drop the node's material when no other object (in any scene) still uses it.
    const materialId = node.materialId;
    const stillUsed =
      materialId !== null &&
      next.scenes.some((s) => s.nodes.some((n) => n.materialId === materialId));
    set({
      project: {
        ...next,
        materials: stillUsed || !materialId ? next.materials : next.materials.filter((m) => m.id !== materialId),
      },
      selectedId: get().selectedId === id ? null : get().selectedId,
      dirty: true,
    });
  },

  duplicateNode: (id) => {
    const project = get().project;
    if (!project) return null;
    const scene = getActiveScene(project);
    const source = scene.nodes.find((n) => n.id === id);
    if (!source) return null;
    const material = project.materials.find((m) => m.id === source.materialId);
    const draft = cloneNodeDraft(
      source,
      material,
      scene.nodes.map((n) => n.name),
    );
    const next = withActiveScene(project, (s) => ({ ...s, nodes: [...s.nodes, draft.node] }));
    set({
      project: {
        ...next,
        materials: draft.material ? [...next.materials, draft.material] : next.materials,
      },
      selectedId: draft.node.id,
      dirty: true,
    });
    return draft.node.id;
  },

  updateProjectMeta: (patch) => {
    const project = get().project;
    if (!project) return;
    const name = patch.name?.trim();
    set({
      project: touch({
        ...project,
        meta: {
          ...project.meta,
          ...(name ? { name } : {}),
          ...(patch.description !== undefined ? { description: patch.description.trim() } : {}),
        },
      }),
      dirty: true,
    });
  },

  updateProjectSettings: (patch) => {
    const project = get().project;
    if (!project) return;
    set({
      project: touch({ ...project, settings: { ...project.settings, ...patch } }),
      dirty: true,
    });
  },

  addScene: () => {
    const project = get().project;
    if (!project) return null;
    const name = uniqueName(
      'Scene',
      project.scenes.map((s) => s.name),
    );
    const scene = createScene(name);
    set({
      project: touch({ ...project, scenes: [...project.scenes, scene], activeSceneId: scene.id }),
      selectedId: null,
      dirty: true,
    });
    return scene.id;
  },

  switchScene: (sceneId) => {
    const project = get().project;
    if (!project || project.activeSceneId === sceneId) return;
    if (!project.scenes.some((s) => s.id === sceneId)) return;
    set({ project: touch({ ...project, activeSceneId: sceneId }), selectedId: null, dirty: true });
  },

  addAsset: (asset) => {
    const project = get().project;
    if (!project) return;
    set({ project: touch({ ...project, assets: [...project.assets, asset] }), dirty: true });
  },

  removeAsset: (assetId) => {
    const project = get().project;
    if (!project) return { ok: false, reason: 'No project is open.' };
    const objectUses = project.scenes.reduce(
      (sum, s) => sum + s.nodes.filter((n) => n.assetId === assetId).length,
      0,
    );
    const materialUses = project.materials.filter((m) => m.textureAssetId === assetId).length;
    if (objectUses > 0 || materialUses > 0) {
      const parts: string[] = [];
      if (objectUses > 0) parts.push(`${objectUses} object${objectUses === 1 ? '' : 's'}`);
      if (materialUses > 0) parts.push(`${materialUses} material${materialUses === 1 ? '' : 's'}`);
      return { ok: false, reason: `It is still used by ${parts.join(' and ')}. Remove those first.` };
    }
    set({
      project: touch({ ...project, assets: project.assets.filter((a) => a.id !== assetId) }),
      dirty: true,
    });
    return { ok: true };
  },
}));
