import { migrateProject, ProjectFormatError } from './migrate';
import type { Project } from './types';

/** Converts a project to JSON text. Pass `pretty` for human-readable export files. */
export function serializeProject(project: Project, pretty = false): string {
  return JSON.stringify(project, null, pretty ? 2 : undefined);
}

/** Parses JSON text, migrates it to the current format and validates it. */
export function deserializeProject(text: string): Project {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new ProjectFormatError('The file is not valid JSON.');
  }
  return migrateProject(raw);
}
