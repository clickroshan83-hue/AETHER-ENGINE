import {
  createBundle,
  parseBundle,
  type BundleAsset,
  type Project,
} from '@aether/project-format';
import { base64ToBytes, bytesToBase64, createId, slugify } from '@aether/shared';
import { useAppStore, toast } from '@/stores/appStore';
import { useEditorStore } from '@/stores/editorStore';
import { downloadText } from './download';
import { getAsset, loadProject, putAsset, saveProject } from './storage';

function describe(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** Loads a stored project into the editor and switches to the editor screen. */
export async function openProject(id: string): Promise<boolean> {
  try {
    const project = await loadProject(id);
    if (!project) {
      toast('error', 'That project could not be found. It may have been deleted.');
      return false;
    }
    useEditorStore.getState().loadProject(project);
    useAppStore.getState().navigate('editor');
    return true;
  } catch (error) {
    toast('error', `Could not open the project: ${describe(error)}`);
    return false;
  }
}

/** Saves the open project to browser storage. Returns true on success. */
export async function saveCurrentProject(options: { silent?: boolean } = {}): Promise<boolean> {
  const project = useEditorStore.getState().project;
  if (!project) return false;
  try {
    await saveProject(project);
    useEditorStore.getState().markSaved(project);
    if (!options.silent) toast('success', 'Project saved to this device.');
    return true;
  } catch (error) {
    toast('error', `Saving failed: ${describe(error)}`);
    return false;
  }
}

/** Reverts the open project to the last version saved in browser storage. */
export async function reloadSavedProject(): Promise<boolean> {
  const current = useEditorStore.getState().project;
  if (!current) return false;
  try {
    const saved = await loadProject(current.id);
    if (!saved) {
      toast('error', 'Nothing has been saved for this project yet.');
      return false;
    }
    useEditorStore.getState().loadProject(saved);
    toast('success', 'Reloaded the last saved version.');
    return true;
  } catch (error) {
    toast('error', `Could not reload: ${describe(error)}`);
    return false;
  }
}

/** Builds a bundle (project + asset bytes) for a stored or open project and downloads it. */
export async function exportProject(project: Project): Promise<boolean> {
  try {
    const assets: Record<string, BundleAsset> = {};
    for (const ref of project.assets) {
      const blob = await getAsset(project.id, ref.id);
      if (!blob) continue; // asset bytes missing: export what exists
      assets[ref.id] = {
        mime: ref.mime,
        data: bytesToBase64(new Uint8Array(await blob.arrayBuffer())),
      };
    }
    const bundle = createBundle(project, assets);
    downloadText(`${slugify(project.meta.name)}.aether.json`, JSON.stringify(bundle, null, 2));
    const missing = project.assets.length - Object.keys(assets).length;
    toast(
      missing > 0 ? 'info' : 'success',
      missing > 0
        ? `Exported, but ${missing} asset file${missing === 1 ? ' was' : 's were'} missing from storage.`
        : 'Project file exported.',
    );
    return true;
  } catch (error) {
    toast('error', `Export failed: ${describe(error)}`);
    return false;
  }
}

/** Imports a `.aether.json` file as a NEW project. Returns the new project id. */
export async function importProjectFile(file: File): Promise<string | null> {
  try {
    if (file.size > 400 * 1024 * 1024) throw new Error('The file is too large to import.');
    const { project, assets } = parseBundle(await file.text());
    const imported: Project = {
      ...project,
      id: createId('proj'),
      meta: { ...project.meta, updatedAt: new Date().toISOString() },
    };
    await saveProject(imported);
    for (const [assetId, asset] of Object.entries(assets)) {
      if (!imported.assets.some((a) => a.id === assetId)) continue;
      const bytes = base64ToBytes(asset.data);
      await putAsset(imported.id, assetId, new Blob([bytes], { type: asset.mime }));
    }
    toast('success', `Imported "${imported.meta.name}".`);
    return imported.id;
  } catch (error) {
    toast('error', `Import failed: ${describe(error)}`);
    return null;
  }
}
