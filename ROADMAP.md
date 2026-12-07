# Roadmap

Status legend: done = in v0.1.0; planned = not started. Dates are intentionally absent.

## 0.1.0 - Foundation (done)
Projects with local persistence, Three.js editor, hierarchy, inspector, asset import (GLB/glTF/PNG/JPG/WebP),
preview play/pause/stop, versioned project format, AI/MCP design documents, GitHub Pages deployment.

## 0.2 - Editing quality (planned)
- Undo / redo (command history in `editorStore`)
- Object parenting and groups; multi-select
- Texture/material library independent of objects; PBR maps (normal, roughness)
- Shadow and render quality presets (`engine/renderer`)
- Automated browser tests (Playwright) including mobile viewports

## 0.3 - Runtime (planned)
- Fixed-timestep game loop in `engine/core`
- Physics (WASM engine), colliders in the project format
- Animation clip playback for imported models
- Audio import and positional playback

## 0.4 - Scripting (planned)
- Sandboxed scripts (Web Worker), script assets, component model
- Play-mode inspector for live values

## 0.5 - Terrain and worlds (planned)
- Heightmap terrain tools, foliage scattering, skyboxes

## 0.6 - Claude integration (planned)
Follow `ai/documentation/IMPLEMENTATION_PLAN.md`: read-only `inspect_scene` first, then approved write tools,
then preview diagnostics.

## 0.7 - Export (planned)
- Standalone web build of a game
- Android export (Capacitor / TWA / native wrapper - decision pending)

## 1.0 - Desktop editor (planned)
Electron or Tauri shell around the same editor, with native file access and heavier asset pipelines.
