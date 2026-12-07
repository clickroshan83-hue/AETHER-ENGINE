# Security

## Secrets
- Never commit API keys, tokens, `.env` files or private keys (`.gitignore` blocks `.env*` and key files).
- The frontend contains **no** secrets and makes **no** network calls except loading its own static files.
- Future AI features run through a server that reads secrets from environment variables (`server/README.md`).

## Data handling today
- Projects and imported files stay in your browser (IndexedDB). Nothing is uploaded.
- Exported `.aether.json` files contain your scene and assets; share them only deliberately.
- Imported files are validated by size, extension and content signatures. glTF files that reference external
  URLs are rejected, so a file cannot make the editor fetch remote resources.
- Project files are validated before use (types, ranges, references). Do not open project files from sources
  you do not trust more than you would any other document, although parsing is data-only (no code execution).

## Planned features that need review before shipping
- **Scripting** executes user code: must run in an isolated Worker, no DOM/storage access, with AI-generated
  scripts always shown to the user first.
- **MCP connector**: authentication, per-session permissions, rate limits, audit log (see
  `ai/documentation/PERMISSION_MODEL.md`).
- **Cloud sync/export**: transport encryption, access control, malware scanning of uploads.

## Reporting a vulnerability
Open a private security advisory on the GitHub repository (Security -> Report a vulnerability) rather than a
public issue.
