import { describe, expect, it } from 'vitest';
import { base64ToBytes, bytesToBase64, clamp, createId, degToRad, radToDeg, slugify } from '@aether/shared';
import { MCP_TOOLS, REQUIRED_TOOL_NAMES } from '@aether/ai-tools';

describe('shared helpers', () => {
  it('creates unique prefixed ids', () => {
    const ids = new Set(Array.from({ length: 500 }, () => createId('obj')));
    expect(ids.size).toBe(500);
    for (const id of ids) expect(id).toMatch(/^obj_[0-9a-f]{12}$/);
  });
  it('clamps and converts angles', () => {
    expect(clamp(5, 0, 1)).toBe(1);
    expect(clamp(-5, 0, 1)).toBe(0);
    expect(radToDeg(degToRad(90))).toBeCloseTo(90, 10);
  });
  it('round-trips base64 including large buffers', () => {
    const data = new Uint8Array(100_000).map((_, i) => i % 256);
    expect(base64ToBytes(bytesToBase64(data))).toEqual(data);
  });
  it('slugifies names for file exports', () => {
    expect(slugify('My Game!!')).toBe('my-game');
    expect(slugify('***')).toBe('project');
  });
});

describe('planned MCP tool schemas', () => {
  it('defines exactly the required tools', () => {
    expect(MCP_TOOLS.map((t) => t.name).sort()).toEqual([...REQUIRED_TOOL_NAMES].sort());
  });
  it('gives every tool a strict object input schema and a permission class', () => {
    for (const tool of MCP_TOOLS) {
      const schema = tool.inputSchema as { type?: string; additionalProperties?: boolean; required?: string[] };
      expect(schema.type).toBe('object');
      expect(schema.additionalProperties).toBe(false);
      expect(Array.isArray(schema.required)).toBe(true);
      expect(['read', 'write', 'destructive', 'execute']).toContain(tool.permission);
    }
  });
  it('marks delete_object destructive and inspect_scene read-only', () => {
    expect(MCP_TOOLS.find((t) => t.name === 'delete_object')?.permission).toBe('destructive');
    expect(MCP_TOOLS.find((t) => t.name === 'inspect_scene')?.permission).toBe('read');
  });
});
