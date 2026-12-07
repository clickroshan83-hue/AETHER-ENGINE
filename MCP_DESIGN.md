# MCP design

**Status: design only.**

The planned MCP server (`server/`) uses the Model Context Protocol to expose AETHER ENGINE to Claude.

## Transport and auth
- Streamable HTTP endpoint behind HTTPS; OAuth or per-user token chosen at implementation time.
- A user links an open editor session by entering a short pairing code shown in the Claude panel.
- Tokens and any Anthropic credentials live in server environment variables only.

## Tools
Eleven tools, defined in `ai/mcp-tools/tool-schemas.json`: `create_project`, `create_scene`, `add_object`,
`update_object`, `delete_object`, `create_material`, `configure_lighting`, `import_asset`, `save_scene`,
`inspect_scene`, `run_preview`. See `TOOL_SCHEMAS.md`.

## Resources (planned)
Read-only resources: current scene summary, project settings, asset list, format version.

## Error model
Tool results are `{ ok: true, ... }` or `{ ok: false, error: { code, message } }` with codes such as
`validation_failed`, `permission_denied`, `user_rejected`, `not_found`, `no_session`.
