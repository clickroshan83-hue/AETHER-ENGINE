# Contributing

## Setup
```bash
npm install
npm run dev
```
Run `npm run check` (typecheck + lint + tests) before every commit.

## Guidelines
- TypeScript strict; no `any`. Keep engine and project-format code free of React.
- Every visible control must work, or be clearly labelled "coming soon" / "not available yet". No fake data
  presented as real.
- State changes go through store actions; do not mutate Three.js objects from components.
- Touch targets are at least 44px; no hover-only controls; no horizontal page scroll at 360px.
- Add unit tests for logic in `packages/`, stores and utilities. Add a migration + test whenever the project
  format changes.
- Keep dependencies pinned and minimal; justify new ones in the pull request.
- Never commit secrets.

## Project layout
See the README and `docs/ARCHITECTURE.md`. To add an engine module follow `engine/README.md`.

## Commit style
Short imperative subject (`Add cone primitive`), details in the body when needed.
