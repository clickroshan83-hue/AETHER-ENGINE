# Implementation plan

1. **Action Gateway** in the editor: schema validation, permission prompts, apply via store actions. Unit tests.
2. **Undo/redo and task grouping** in `editorStore`.
3. **Local pairing** protocol and session tokens.
4. **MCP server** (`server/`): `inspect_scene` only (read-only), deploy, secrets via environment variables.
5. Add write tools one by one, each with tests and a permission class.
6. `run_preview` diagnostics (errors, object counts, frame time).
7. Security review, rate limits, audit log, then release.

Nothing above is built in v0.1.0.
