# AI integration (Claude via MCP)

**Status in v0.1.0: design and documentation only. There is no Claude connector and no AI feature that
calls a model.** The editor's Claude panel states this and offers one real helper: *Copy scene summary*
(JSON you can paste into a Claude conversation).

## Planned approach
Claude will talk to AETHER ENGINE through a custom **MCP (Model Context Protocol) server** hosted by the
planned `server/`. The server exposes 11 tools - `create_project`, `create_scene`, `add_object`,
`update_object`, `delete_object`, `create_material`, `configure_lighting`, `import_asset`, `save_scene`,
`inspect_scene`, `run_preview` - whose JSON Schemas already exist in `ai/mcp-tools/tool-schemas.json`.

The connector never edits project data itself. It sends *proposed actions* to the open editor session,
which validates them with `@aether/project-format`, checks permissions, applies them through the same store
actions a human uses, and reports the result.

## Security rules (non-negotiable)
- No Anthropic API key or OAuth secret in frontend code, the repository or GitHub Pages output.
- Secrets exist only in server-side environment variables.
- Destructive tools (`delete_object`) always require explicit user approval; write tools follow the
  session's permission mode.

## Where the details are
| Topic | File |
|---|---|
| Architecture | `ai/documentation/ARCHITECTURE.md` |
| MCP design | `ai/documentation/MCP_DESIGN.md` |
| Tool behaviour | `ai/documentation/TOOL_SCHEMAS.md` |
| Permission model | `ai/documentation/PERMISSION_MODEL.md` |
| Task execution | `ai/documentation/TASK_EXECUTION.md` |
| Build plan | `ai/documentation/IMPLEMENTATION_PLAN.md` |
