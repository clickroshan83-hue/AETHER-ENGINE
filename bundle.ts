import { APP_VERSION } from '@aether/shared';
import { migrateProject, ProjectFormatError } from './migrate';
import type { Project } from './types';

/** Bytes of one asset, base64-encoded so the bundle stays a single JSON file. */
export interface BundleAsset {
  mime: string;
  data: string;
}

/**
 * Portable export file (`*.aether.json`): the project plus the bytes of every
 * imported asset. This is what "Export project" writes and "Import project" reads.
 */
export interface ProjectBundle {
  aetherBundle: 1;
  exportedAt: string;
  exportedBy: string;
  project: Project;
  assets: Record<string, BundleAsset>;
}

export function createBundle(project: Project, assets: Record<string, BundleAsset>): ProjectBundle {
  return {
    aetherBundle: 1,
    exportedAt: new Date().toISOString(),
    exportedBy: `AETHER ENGINE ${APP_VERSION}`,
    project,
    assets,
  };
}

export interface ParsedBundle {
  project: Project;
  assets: Record<string, BundleAsset>;
}

/** Accepts a bundle or a bare project JSON file. */
export function parseBundle(text: string): ParsedBundle {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new ProjectFormatError('The file is not valid JSON.');
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    throw new ProjectFormatError('The file does not look like an AETHER project.');
  }
  const obj = raw as Record<string, unknown>;

  if (obj.aetherBundle === undefined) {
    // Bare project file without embedded assets.
    return { project: migrateProject(obj), assets: {} };
  }
  if (obj.aetherBundle !== 1) {
    throw new ProjectFormatError('This bundle was created by a newer version of AETHER ENGINE.');
  }
  const project = migrateProject(obj.project);
  const assets: Record<string, BundleAsset> = {};
  const rawAssets = obj.assets;
  if (typeof rawAssets === 'object' && rawAssets !== null) {
    for (const [id, value] of Object.entries(rawAssets as Record<string, unknown>)) {
      const v = value as Partial<BundleAsset> | null;
      if (v && typeof v.mime === 'string' && typeof v.data === 'string') {
        assets[id] = { mime: v.mime, data: v.data };
      }
    }
  }
  return { project, assets };
}
