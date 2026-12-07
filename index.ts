/** Shared constants and tiny pure helpers. No browser or Three.js dependencies. */

export const APP_NAME = 'AETHER ENGINE';
export const APP_VERSION = '0.1.0';

/** Creates a short, collision-resistant id such as `obj_3f9a1c0b7d2e`. */
export function createId(prefix = 'id'): string {
  let raw: string;
  const c = (globalThis as { crypto?: Crypto }).crypto;
  if (c && typeof c.randomUUID === 'function') {
    raw = c.randomUUID().replace(/-/g, '');
  } else {
    raw = Array.from({ length: 4 }, () =>
      Math.floor(Math.random() * 0xffffffff)
        .toString(16)
        .padStart(8, '0'),
    ).join('');
  }
  return `${prefix}_${raw.slice(0, 12)}`;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function degToRad(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

export function radToDeg(radians: number): number {
  return (radians * 180) / Math.PI;
}

export function roundTo(value: number, digits = 4): number {
  const f = 10 ** digits;
  return Math.round(value * f) / f;
}

/** Encodes bytes as base64 (chunked so large assets do not overflow the call stack). */
export function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

export function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/** Lower-case, filesystem-safe slug used for exported file names. */
export function slugify(text: string, fallback = 'project'): string {
  const slug = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return slug || fallback;
}
