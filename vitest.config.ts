import { defineConfig } from 'vitest/config';
import { fileURLToPath, URL } from 'node:url';

const r = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  resolve: {
    alias: [
      { find: '@aether/shared', replacement: r('./packages/shared/src/index.ts') },
      { find: '@aether/project-format', replacement: r('./packages/project-format/src/index.ts') },
      { find: '@aether/engine', replacement: r('./engine/index.ts') },
      { find: '@aether/ai-tools', replacement: r('./ai/mcp-tools/index.ts') },
      { find: /^@\//, replacement: r('./apps/web-editor/src/') },
    ],
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
