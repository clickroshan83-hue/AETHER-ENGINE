# Changelog

## 0.1.0 - Foundation release

First release of the web editor, project format, preview runtime and AI design documents.

### Verification status of this release (read this)

The environment that generated this release had **no network access**, so npm packages could not be
installed. Consequently:

| Check | Status |
|---|---|
| Unit tests (project format, editor store, asset validation, shared helpers, MCP schemas) | **Executed: 48/48 passed**, but run with a small Node harness that substitutes minimal stand-ins for `vitest` and `zustand` - not with the real Vitest. |
| `npm run test` (real Vitest) | **Not executed** |
| `npm run typecheck` (full `tsc`, React/Three types) | **Not executed.** Only the dependency-free modules (`packages/`, `ai/`, `tests/`, asset validation) were type-checked, with no errors. |
| `npm run lint` | **Not executed** |
| `npm run build` | **Not executed** |
| Visual / mobile-viewport testing at 360 / 390 / 430 px | **Not executed.** The CSS is written for those widths but was not viewed in a browser. |
| Three.js viewport, transform controls, picking, GLB loading | **Not executed** (needs a browser). |

Expect to fix small issues on first run. Please run `npm install && npm run check && npm run build`.
