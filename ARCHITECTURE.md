# Architecture

## Overview

```
                 +------------------------------ apps/web-editor ------------------------------+
                 |  React UI (dashboard, editor, panels)                                        |
                 |    |  reads/writes                                                           |
                 |  Zustand stores:  editorStore (project, selection, mode)   appStore (nav,    |
                 |                   settings, toasts)                                          |
                 |    |                                  |                                      |
                 |  ViewportController (Three.js)   utils/storage (IndexedDB)  assetCache       |
                 +------|---------------------------------|-----------------------|-------------+
                        v                                 v                       v
                 engine/ (SceneSync, materials,     packages/project-format   engine SceneResources
                 PreviewRuntime)                    (types, validate, migrate)  (models, textures)
```

## Layers and rules

| Layer | Folder | May import | Must not import |
|---|---|---|---|
| Shared helpers | `packages/shared` | nothing | anything else |
| Project format | `packages/project-format` | `shared` | React, Three.js, DOM |
| Engine | `engine/` | `shared`, `project-format`, `three` | React, editor code |
| Editor app | `apps/web-editor` | all of the above, React, Zustand | - |
| AI design | `ai/` | (data + types only today) | secrets, network code in the frontend |

Path aliases (`@aether/shared`, `@aether/project-format`, `@aether/engine`, `@aether/ai-tools`, `@/`)
are defined in `tsconfig.json`, `apps/web-editor/vite.config.ts` and `vitest.config.ts` - keep all three
in sync when adding one.

## Data flow

1. **State** is the `Project` object inside `editorStore`. All edits are immutable updates through store
   actions (`addNode`, `updateNode`, ...). Nothing mutates a Three.js object directly from the UI.
2. The React `Viewport` component passes the active scene's nodes + materials to
   `ViewportController.sync()`, which calls `engine/SceneSync.apply()`. `SceneSync` creates, updates and
   removes Three.js objects so they match the data. The same class powers the preview runtime.
3. User gestures in the viewport (tap to select, drag a transform handle) call back into the store
   (`select`, `updateNode`), which re-renders the hierarchy and inspector. While a handle is being dragged
   the gizmo owns the object's transform so the sync does not fight it.
4. **Persistence**: `utils/storage.ts` stores each project (JSON) and each imported file (Blob) in
   IndexedDB. Autosave is debounced; `markSaved` only clears the dirty flag if nothing changed during the save.
5. **Assets**: `assetCache` decodes GLB/glTF/image bytes once and implements the engine's
   `SceneResources` interface, so editor and preview share them.

## Project format

`packages/project-format` defines `Project` (format version, metadata, settings, materials, asset
references, scenes of nodes). Rotations are stored in degrees. `migrateProject` upgrades older versions
step by step (`MIGRATIONS[n]` upgrades n -> n+1) and then `validateProject` checks structure, ranges,
ids and cross-references. Unknown newer versions are rejected with a clear message.

### Changing the format

1. Bump `PROJECT_FORMAT_VERSION` in `types.ts`.
2. Add `MIGRATIONS[oldVersion]` in `migrate.ts` that returns the upgraded raw object.
3. Update `validateProject` and the factories; add tests in `tests/project-format.test.ts`.

## Navigation

There is no URL router: screens are an in-app state (`appStore.screen`) mirrored into `history.pushState`
so Android's Back button works. This also makes GitHub Pages hosting trivial - there are no deep links to
break; `public/404.html` redirects unknown paths to the app root.

## Adding an engine module

See `engine/README.md`. In short: new folder, no React imports, data in via interfaces, export from
`engine/index.ts`, tests under `tests/`, format version bump if saved data changes.
