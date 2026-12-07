# ai/claude-connector

**Status: not implemented (v0.1.0).** There is no Claude connector in this release. The editor's
"Claude" panel says so explicitly.

This folder is reserved for the future connector: an MCP server that exposes the tools defined in
`../mcp-tools/tool-schemas.json` to Claude and relays approved actions to the editor.

Rules that apply to everything built here:

- No Anthropic API key, OAuth client secret or token is ever placed in frontend code or committed
  to the repository. Credentials live only in server-side environment variables.
- The connector never edits project data directly. It sends *proposed actions* to the editor,
  which validates them with `@aether/project-format` and applies them only after the permission
  checks described in `../documentation/PERMISSION_MODEL.md`.
- Implementation plan and phases: `../documentation/IMPLEMENTATION_PLAN.md`.
