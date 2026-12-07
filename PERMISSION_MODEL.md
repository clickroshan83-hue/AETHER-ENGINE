# Permission model

**Status: design only.**

Each tool has a class: `read`, `write`, `destructive`, `execute` (see `TOOL_SCHEMAS.md`).

| Mode (per session, chosen by user) | read | write | destructive | execute |
|---|---|---|---|---|
| Ask for everything | ask | ask | ask | ask |
| Allow reads (default) | allow | ask | ask | ask |
| Allow edits | allow | allow | ask | ask |

Rules
- `destructive` tools can never be set to automatic.
- The user sees a plain-language summary of each pending action and can approve, reject, or approve all
  similar actions for the session.
- Sessions expire; closing the editor ends the session.
- Rate limits and an audit log (tool, arguments, decision, time) are kept per session.
- AI-supplied text (names, descriptions) is rendered as text, never as HTML.
