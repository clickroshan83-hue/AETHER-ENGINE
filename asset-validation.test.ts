import { describe, expect, it } from 'vitest';
import { validateAssetFile } from '@/assets/assetValidation';

const bytes = (...values: number[]) => new Uint8Array(values);
const PNG = bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0);
const JPG = bytes(0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0);
const GLB = bytes(0x67, 0x6c, 0x54, 0x46, 2, 0, 0, 0);
const WEBP = bytes(0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50);
const text = (s: string) => new TextEncoder().encode(s);

describe('validateAssetFile', () => {
  it('accepts valid files of every supported format', () => {
    expect(validateAssetFile('a.png', 100, PNG)).toMatchObject({ ok: true, format: 'png', kind: 'texture' });
    expect(validateAssetFile('a.jpg', 100, JPG)).toMatchObject({ ok: true, format: 'jpg' });
    expect(validateAssetFile('a.JPEG', 100, JPG)).toMatchObject({ ok: true, format: 'jpg' });
    expect(validateAssetFile('a.webp', 100, WEBP)).toMatchObject({ ok: true, format: 'webp' });
    expect(validateAssetFile('a.glb', 100, GLB)).toMatchObject({ ok: true, format: 'glb', kind: 'model' });
  });

  it('accepts a self-contained glTF 2.0 file', () => {
    const json = JSON.stringify({ asset: { version: '2.0' }, buffers: [{ uri: 'data:application/octet-stream;base64,AAAA' }] });
    expect(validateAssetFile('m.gltf', json.length, text(json))).toMatchObject({ ok: true, format: 'gltf' });
  });

  it('rejects glTF with external resources and explains why', () => {
    const json = JSON.stringify({ asset: { version: '2.0' }, buffers: [{ uri: 'model.bin' }] });
    const r = validateAssetFile('m.gltf', json.length, text(json));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/external/);
  });

  it('rejects unsupported extensions', () => {
    const r = validateAssetFile('song.mp3', 100, bytes(1, 2, 3));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/not supported/);
    expect(validateAssetFile('model.fbx', 100, bytes(1)).ok).toBe(false);
  });

  it('rejects files whose contents do not match the extension', () => {
    expect(validateAssetFile('fake.png', 100, JPG).ok).toBe(false);
    expect(validateAssetFile('fake.glb', 100, PNG).ok).toBe(false);
    expect(validateAssetFile('fake.webp', 100, PNG).ok).toBe(false);
  });

  it('rejects empty and oversized files', () => {
    expect(validateAssetFile('a.png', 0, new Uint8Array(0)).ok).toBe(false);
    expect(validateAssetFile('a.png', 30 * 1024 * 1024, PNG).ok).toBe(false);
    expect(validateAssetFile('a.glb', 60 * 1024 * 1024, GLB).ok).toBe(false);
  });

  it('rejects broken glTF JSON and non-2.0 glTF', () => {
    expect(validateAssetFile('m.gltf', 5, text('{bad')).ok).toBe(false);
    const v1 = JSON.stringify({ asset: { version: '1.0' } });
    expect(validateAssetFile('m.gltf', v1.length, text(v1)).ok).toBe(false);
  });
});
