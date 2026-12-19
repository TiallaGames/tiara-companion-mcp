# TiaraCompanion MCP

[![MCPScope Grade A+](https://tialla.org/mcpscope/badge/88517ed968bc.svg)](https://tialla.org/mcpscope/report/88517ed968bc)

**Give Claude Code, OpenClaw, Cursor, Windsurf, and Codex a live anime desktop companion — in one command, zero npm dependencies, ~757 tokens total.**

When background coding agents run long builds, refactors, or test suites, you shouldn't have to stare at terminal logs. **TiaraCompanion MCP** opens a lightweight live companion stage (or bridges directly to **LATIA 3D** on Windows) that reacts visually and vocally to every step: `thinking`, `coding`, `testing`, `celebrating`, `alert`, and `waiting`.

---

## Quick Start

### 1. Add as an MCP Server (Claude Code / Cursor / OpenClaw)

```json
{
  "mcpServers": {
    "tiara-companion": {
      "command": "npx",
      "args": ["-y", "tiara-companion-mcp"]
    }
  }
}
```

Then open the live stage printed to stderr (default `http://127.0.0.1:17910/`), or ask your agent: *"Open my companion stage and celebrate when tests pass."*

### 2. Zero-Token Claude Code Hooks (Optional)

Wire TiaraCompanion directly into `~/.claude/settings.json` hooks so your companion reacts to tool runs and completions without burning a single MCP token:

```json
{
  "hooks": {
    "Stop": [
      {
        "hooks": [
          { "type": "command", "command": "npx -y tiara-companion-mcp hook celebrating \"Task finished!\"" }
        ]
      }
    ],
    "Notification": [
      {
        "hooks": [
          { "type": "command", "command": "npx -y tiara-companion-mcp hook waiting \"Needs your input!\"" }
        ]
      }
    ]
  }
}
```

### 3. Upgrade to Full 3D Desktop Companion + Game (**LATIA**)

Already running **LATIA** or **LLATIA**? Set `LATIA_COMPANION_URL=http://127.0.0.1:1234` and every agent mood/status event forwards straight to your 3D character!

- **LATIA 3D Desktop Companion & Game** (one-time purchase, $10–$20 on Steam / TapTap / itch.io): https://tialla.org/games/latia
- **TIALLA AI Companion Pass** ($4/mo or $33.60 first year — lightweight 3D cloud chat + custom VRM + custom voice): https://tialla.org/assistant
- **LLATIA** (free open-source Windows local-first AI Agent workspace): https://github.com/TiallaGames/LLATIA

---

## License

MIT
