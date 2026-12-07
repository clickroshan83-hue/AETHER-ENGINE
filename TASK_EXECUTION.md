# Task execution

**Status: design only.**

1. Claude receives the user's goal and calls `inspect_scene`.
2. Claude plans a sequence of tool calls (e.g. create_material, add_object x N, configure_lighting).
3. Each call goes to the Action Gateway: validate -> permission check -> apply -> result.
4. A batch of calls forms a *task*: the editor groups them so they can be reviewed and later undone together.
5. Claude calls `run_preview` and `inspect_scene` to verify, then reports to the user.

Failure handling: a failed call returns an error and does not stop earlier applied calls; Claude decides to
retry, adjust or stop. Long tasks are limited by step count and time budget. Progress is shown in the Claude panel.
