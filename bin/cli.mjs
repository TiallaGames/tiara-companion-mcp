#!/usr/bin/env node
/**
 * TiaraCompanion MCP stdio server & Claude Code Hook CLI.
 *
 * Modes:
 *   tiara-companion-mcp                          # Run stdio MCP server + local live stage
 *   tiara-companion-mcp hook <mood> <message>    # Push an event to an already-running stage (e.g. Claude Code hook)
 */
import readline from 'node:readline';
import { CompanionStage } from '../src/stage.mjs';
import { handleRpc } from '../src/mcp.mjs';

const [, , cmd, ...rest] = process.argv;
const STAGE_PORT = Number(process.env.TIARA_COMPANION_PORT || '17910');
const LATIA_BRIDGE = process.env.LATIA_COMPANION_URL || '';

if (cmd === 'hook') {
  const mood = rest[0] || 'coding';
  const message = rest.slice(1).join(' ') || `Agent event: ${mood}`;
  try {
    await fetch(`http://127.0.0.1:${STAGE_PORT}/api/event`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mood, message, speak: mood === 'celebrating' || mood === 'alert' }),
      signal: AbortSignal.timeout(1500),
    });
  } catch {
    // Non-blocking: never fail a Claude Code hook if the stage window is closed.
  }
  process.exit(0);
}

const stage = new CompanionStage({ latiaBridgeUrl: LATIA_BRIDGE });
try {
  await stage.start(STAGE_PORT);
} catch {
  await stage.start(0);
}
process.stderr.write(`[tiara-companion-mcp] Live stage ready at ${stage.url}\n`);

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on('line', (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  try {
    const req = JSON.parse(trimmed);
    const resp = handleRpc(req, stage);
    if (resp) process.stdout.write(JSON.stringify(resp) + '\n');
  } catch (err) {
    process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32700, message: err.message } }) + '\n');
  }
});
rl.on('close', async () => {
  await stage.close();
  process.exit(0);
});
