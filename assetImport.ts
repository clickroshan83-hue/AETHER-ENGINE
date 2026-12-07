import { createId } from '@aether/shared';
import type { AssetRef } from '@aether/project-format';
import { toast } from '@/stores/appStore';
import { useEditorStore } from '@/stores/editorStore';
import { putAsset, deleteAsset } from '@/utils/storage';
import { assetCache } from './assetCache';
import { validateAssetFile } from './assetValidation';

/** Reads the leading bytes (or the whole file for .gltf, which is JSON text). */
async function readForValidation(file: File): Promise<Uint8Array> {
  const whole = file.name.toLowerCase().endsWith('.gltf');
  const slice = whole ? file : file.slice(0, 16);
  return new Uint8Array(await slice.arrayBuffer());
}

/**
 * Validates, stores and decodes the chosen files, adding them to the open
 * project. Problems are reported with a toast per file; valid files still import.
 */
export async function importAssetFiles(files: FileList | File[]): Promise<number> {
  const store = useEditorStore.getState();
  const project = store.project;
  if (!project) return 0;
  let imported = 0;

  for (const file of Array.from(files)) {
    try {
      const bytes = await readForValidation(file);
      const result = validateAssetFile(file.name, file.size, bytes);
      if (!result.ok) {
        toast('error', result.error);
        continue;
      }
      const ref: AssetRef = {
        id: createId('asset'),
        name: file.name,
        kind: result.kind,
        format: result.format,
        mime: result.mime,
        size: file.size,
        addedAt: new Date().toISOString(),
      };
      // Make sure the file can actually be decoded before keeping it.
      await assetCache.load(ref, file);
      await putAsset(project.id, ref.id, file);
      useEditorStore.getState().addAsset(ref);
      useEditorStore.getState().bumpAssetRevision();
      imported += 1;
    } catch (error) {
      toast('error', error instanceof Error ? error.message : `Could not import "${file.name}".`);
    }
  }
  if (imported > 0) toast('success', `Imported ${imported} file${imported === 1 ? '' : 's'}.`);
  return imported;
}

/** Removes an unused asset from the project, storage and memory. */
export async function removeAsset(assetId: string): Promise<void> {
  const project = useEditorStore.getState().project;
  if (!project) return;
  const result = useEditorStore.getState().removeAsset(assetId);
  if (!result.ok) {
    toast('error', result.reason);
    return;
  }
  assetCache.drop(assetId);
  try {
    await deleteAsset(project.id, assetId);
  } catch {
    // The reference is already gone; leftover bytes are harmless and cleaned up with the project.
  }
  useEditorStore.getState().bumpAssetRevision();
}
