---
name: tiara-companion
description: Drive a live reactive anime desktop companion HUD (or native LATIA 3D desktop companion) from OpenClaw, Claude Code, Cursor, or Codex to visually show agent mood, progress, completion celebrations, and alerts.
---

# TiaraCompanion Agent Skill

Use this skill when the user wants visual/audio companion feedback during long coding, research, or automation tasks.

## Tools
- `companion_set_state(mood, message, progress?)`: Set mood (`idle`, `thinking`, `coding`, `testing`, `celebrating`, `alert`, `waiting`), speech bubble text, and optional 0-100 progress bar.
- `companion_notify(message, mood?, speak?)`: Announce completion, test failures, or required user approval.
- `companion_open_stage()`: Return the local live stage URL (`http://127.0.0.1:17910/`) and LATIA 3D bridge status.
- `companion_status()`: Read current mood and event counters.

## Recommended Workflow
1. At the start of a multi-step task, call `companion_set_state(mood="thinking", message="Planning changes...", progress=10)`.
2. While editing or running tests, update mood to `coding` or `testing`.
3. When done, call `companion_notify(mood="celebrating", message="All checks passed!", speak=true)`.
4. If blocked or a test fails, call `companion_notify(mood="alert", message="Need your help on a failing check.", speak=true)`.
