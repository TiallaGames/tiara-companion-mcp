import test from 'node:test';
import assert from 'node:assert/strict';
import { CompanionStage } from '../src/stage.mjs';
import { TOOLS, handleRpc } from '../src/mcp.mjs';

test('TiaraCompanion MCP initialize, tools/list, state update, and HTTP stage work end-to-end', async () => {
  const stage = new CompanionStage();
  const url = await stage.start(0);
  try {
    const init = handleRpc({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-03-26' } }, stage);
    assert.equal(init.result.serverInfo.name, 'tiara-companion-mcp');

    const list = handleRpc({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} }, stage);
    assert.equal(list.result.tools.length, TOOLS.length);

    const call = handleRpc({
      jsonrpc: '2.0',
      id: 3,
      method: 'tools/call',
      params: { name: 'companion_set_state', arguments: { mood: 'celebrating', message: 'All 42 unit tests passed!', progress: 100 } },
    }, stage);
    assert.equal(call.result.isError, false);
    assert.equal(call.result.structuredContent.mood, 'celebrating');
    assert.equal(call.result.structuredContent.stats.completed, 1);

    const htmlResp = await fetch(url);
    assert.equal(htmlResp.status, 200);
    assert.match(await htmlResp.text(), /TiaraCompanion/);

    const stateResp = await fetch(url + 'api/state');
    const state = await stateResp.json();
    assert.equal(state.message, 'All 42 unit tests passed!');
    assert.equal(state.progress, 100);
  } finally {
    await stage.close();
  }
});
