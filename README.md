# server/

**Status: not implemented (v0.1.0).** The editor is a static site and needs no backend today.

A backend becomes necessary for features that must not run in the browser:

- hosting the MCP connector for Claude (`ai/claude-connector`), including OAuth and secret storage;
- cloud project sync and sharing;
- Android build/export jobs.

Hard rule: **no API keys, tokens or secrets in the repository or in the frontend.** The server reads
them from environment variables only. See `docs/SECURITY.md` and `ai/documentation/`.

`src/README.md` describes the intended module layout.
