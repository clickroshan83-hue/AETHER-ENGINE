# Tool schemas

Machine-readable schemas: `ai/mcp-tools/tool-schemas.json` (JSON Schema, `additionalProperties: false`).
Loaded and checked by `ai/mcp-tools/index.ts` and `tests/shared-and-ai.test.ts`.

| Tool | Permission | Purpose |
|---|---|---|
| `inspect_scene` | read | Return nodes, materials and settings of a scene |
| `create_project` | write | Create a project (name, template) |
| `create_scene` | write | Add a scene to the project |
| `add_object` | write | Add a primitive, light, camera or imported model |
| `update_object` | write | Change name, transform, visibility, light/camera props |
| `create_material` | write | Create a material definition |
| `configure_lighting` | write | Set ambient light and add/adjust lights |
| `import_asset` | write | Register an asset the user has already provided |
| `save_scene` | write | Persist the project |
| `delete_object` | destructive | Remove an object (always asks the user) |
| `run_preview` | execute | Start the preview and report diagnostics |

Rules: rotations are degrees; ids are the project's string ids; unknown properties are rejected; every tool
result reports what changed so Claude can verify it with `inspect_scene`.
