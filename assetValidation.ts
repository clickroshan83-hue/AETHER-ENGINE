import type { AssetFormat, AssetKind } from '@aether/project-format';

/**
 * File validation for imported assets. Pure functions (no DOM, no Three.js)
 * so they can be unit tested. Content is checked, not just the file extension.
 */

export const SUPPORTED_EXTENSIONS = ['glb', 'gltf', 'png', 'jpg', 'jpeg', 'webp'] as const;
export const ACCEPT_ATTRIBUTE = SUPPORTED_EXTENSIONS.map((e) => `.${e}`).join(',');

const MAX_MODEL_BYTES = 50 * 1024 * 1024;
const MAX_TEXTURE_BYTES = 20 * 1024 * 1024;

const MIME: Record<AssetFormat, string> = {
  glb: 'model/gltf-binary',
  gltf: 'model/gltf+json',
  png: 'image/png',
  jpg: 'image/jpeg',
  webp: 'image/webp',
};

export interface ValidAsset {
  ok: true;
  format: AssetFormat;
  kind: AssetKind;
  mime: string;
}

export interface InvalidAsset {
  ok: false;
  error: string;
}

export type AssetValidation = ValidAsset | InvalidAsset;

function extensionOf(fileName: string): string {
  const dot = fileName.lastIndexOf('.');
  return dot === -1 ? '' : fileName.slice(dot + 1).toLowerCase();
}

function startsWith(bytes: Uint8Array, signature: number[], offset = 0): boolean {
  if (bytes.length < offset + signature.length) return false;
  return signature.every((b, i) => bytes[offset + i] === b);
}

function checkGltfJson(bytes: Uint8Array, fileName: string): InvalidAsset | null {
  let json: unknown;
  try {
    json = JSON.parse(new TextDecoder('utf-8').decode(bytes));
  } catch {
    return { ok: false, error: `"${fileName}" is not valid glTF: the JSON could not be parsed.` };
  }
  const doc = json as { asset?: { version?: unknown }; buffers?: { uri?: string }[]; images?: { uri?: string }[] };
  const version = doc?.asset?.version;
  if (typeof version !== 'string' || !version.startsWith('2')) {
    return { ok: false, error: `"${fileName}" is not a glTF 2.0 file.` };
  }
  const external = [...(doc.buffers ?? []), ...(doc.images ?? [])].some(
    (r) => typeof r.uri === 'string' && !r.uri.startsWith('data:'),
  );
  if (external) {
    return {
      ok: false,
      error: `"${fileName}" references external files (.bin or images). A lone .gltf cannot load them here - export as a single .glb instead, or embed the data in the .gltf.`,
    };
  }
  return null;
}

/**
 * Validates a file by name, size and leading bytes.
 * `bytes` must contain at least the first 12 bytes; for `.gltf` it must be the whole file.
 */
export function validateAssetFile(fileName: string, size: number, bytes: Uint8Array): AssetValidation {
  const ext = extensionOf(fileName);
  if (!(SUPPORTED_EXTENSIONS as readonly string[]).includes(ext)) {
    return {
      ok: false,
      error: `"${fileName}" is not supported. Supported formats: GLB, glTF, PNG, JPG, JPEG, WebP.`,
    };
  }
  if (size === 0 || bytes.length === 0) {
    return { ok: false, error: `"${fileName}" is empty.` };
  }

  let format: AssetFormat;
  switch (ext) {
    case 'glb':
      format = 'glb';
      break;
    case 'gltf':
      format = 'gltf';
      break;
    case 'png':
      format = 'png';
      break;
    case 'webp':
      format = 'webp';
      break;
    default:
      format = 'jpg'; // jpg and jpeg
  }
  const kind: AssetKind = format === 'glb' || format === 'gltf' ? 'model' : 'texture';
  const limit = kind === 'model' ? MAX_MODEL_BYTES : MAX_TEXTURE_BYTES;
  if (size > limit) {
    return {
      ok: false,
      error: `"${fileName}" is too large (${(size / 1048576).toFixed(1)} MB). The limit for ${kind}s is ${limit / 1048576} MB.`,
    };
  }

  const bad = (what: string): InvalidAsset => ({
    ok: false,
    error: `"${fileName}" does not look like a real ${what} file (its contents do not match the extension).`,
  });

  if (format === 'glb' && !startsWith(bytes, [0x67, 0x6c, 0x54, 0x46])) return bad('GLB');
  if (format === 'png' && !startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return bad('PNG');
  }
  if (format === 'jpg' && !startsWith(bytes, [0xff, 0xd8, 0xff])) return bad('JPEG');
  if (
    format === 'webp' &&
    !(startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) && startsWith(bytes, [0x57, 0x45, 0x42, 0x50], 8))
  ) {
    return bad('WebP');
  }
  if (format === 'gltf') {
    const problem = checkGltfJson(bytes, fileName);
    if (problem) return problem;
  }

  return { ok: true, format, kind, mime: MIME[format] };
}
