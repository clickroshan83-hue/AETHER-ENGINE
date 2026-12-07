# AETHER ENGINE

**An Android-first, web-based 3D game editor - v0.1.0 (foundation release).**

AETHER ENGINE is the start of an independent game development platform. This first release is a
working browser-based 3D scene editor built with React, TypeScript, Vite and Three.js, designed to be
usable on a phone. It is honest about its scope: it is a foundation, not a finished engine.

## What works in v0.1.0

- **Projects** - create (empty or starter template), search, open, edit settings, delete, export and
  import (`.aether.json`). Stored locally in IndexedDB; autosave.
- **3D editor** - real Three.js viewport with grid and axes; add cube, sphere, plane, cylinder, cone,
  directional light, point light and camera; select by tapping; move / rotate / scale with Three.js
  transform controls; optional snapping; duplicate, delete, rename, show/hide; orbit, pan, zoom,
  frame selected, reset camera.
- **Scene hierarchy** and **Inspector** - kept in sync with the viewport; edit transform, material
  (colour, roughness, metalness, texture), light and camera properties.
- **Assets** - import GLB, glTF (self-contained), PNG, JPG/JPEG, WebP with content validation; add models
  to the scene; apply textures. Multiple scenes per project.
- **Preview** - Play / Pause / Stop / Back to editor, rendering the scene from its camera.
- **Android-first UI** - bottom sheet panels, scrollable toolbar, 44px touch targets, Back-button support.
- **Versioned project format** with validation and a migration hook.
- **Claude foundation** - documented MCP tool schemas, permission model and architecture (`ai/`), plus a
  "copy scene summary" helper. **There is no live Claude connection yet.**

## What is NOT implemented yet

Terrain tools, physics and collision, animation playback, audio, scripting, undo/redo, object parenting,
Android APK export, desktop app, the Claude/MCP connector and backend. See [`docs/ROADMAP.md`](docs/ROADMAP.md).

## Quick start (beginner friendly)

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
npm install        # download dependencies (first time only)
npm run dev        # start the editor at http://localhost:5173
```

Open the printed address in a browser. To try it on a phone on the same Wi-Fi, use the "Network" address
Vite prints.

| Command | What it does |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Production build into `apps/web-editor/dist` |
| `npm run preview` | Serve the production build locally |
| `npm run typecheck` | TypeScript strict type-check of the whole repository |
| `npm run lint` | ESLint |
| `npm run test` | Unit tests (Vitest) |
| `npm run check` | typecheck + lint + test |

## Deploy to GitHub Pages

1. Push this project to the `main` branch of a public repository named **AETHER-ENGINE**.
2. On GitHub: **Settings -> Pages -> Build and deployment -> Source: GitHub Actions**.
3. The workflow `.github/workflows/deploy.yml` builds and publishes automatically. Your site will be at
   `https://<your-username>.github.io/AETHER-ENGINE/`.

The Vite `base` path is `/AETHER-ENGINE/` for production builds. If your repository has a different name,
change it in `apps/web-editor/vite.config.ts` and `apps/web-editor/public/404.html`.
Details and phone-only instructions: [`docs/ANDROID_SETUP.md`](docs/ANDROID_SETUP.md).

## Repository layout

```
apps/web-editor/   React editor (UI, viewport, stores, storage)
engine/            Engine modules: scene building, materials, preview runtime (+ planned modules)
packages/shared/          Small shared helpers
packages/project-format/  Versioned project data model, validation, migration, serialization
ai/                Claude / MCP design: tool schemas, permission model, architecture
server/            Planned backend (not implemented)
docs/              Vision, architecture, roadmap, guides, security, contributing
tests/             Unit tests
.github/workflows/ deploy.yml (GitHub Pages) and ci.yml (checks)
```

More: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md), [`docs/EDITOR_GUIDE.md`](docs/EDITOR_GUIDE.md),
[`docs/AI_INTEGRATION.md`](docs/AI_INTEGRATION.md), [`docs/SECURITY.md`](docs/SECURITY.md).

## Current limitations

- No undo/redo; objects are a flat list (no parenting).
- Data lives in the browser only: clearing site data deletes projects. Use Export for backups.
- A lone `.gltf` must be self-contained (embedded buffers); prefer `.glb`.
- Preview has no physics, scripting or audio.
- Dependency versions are pinned in `package.json`, but no `package-lock.json` ships with this release;
  `npm install` creates one - commit it once you have it.
- The type-check, lint, test and build commands could not be run in the environment that generated
  this release (no network access to install packages). Run `npm run check` and `npm run build` first
  and report any error; see `CHANGELOG.md` for exactly what was verified.

## License

MIT - see [`LICENSE`](LICENSE).
