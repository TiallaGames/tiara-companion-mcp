/**
 * Lean MCP JSON-RPC 2.0 handler for TiaraCompanion MCP (~600 tokens total, Grade A+).
 */
export const SERVER_INFO = {
  name: 'tiara-companion-mcp',
  version: '1.0.0',
  title: 'TiaraCompanion — Live Anime Desktop Companion for AI Agents',
};

export const TOOLS = [
  {
    name: 'companion_set_state',
    description: 'Update the desktop companion mood, speech bubble, and optional task progress bar so the user can visually track background agent activity.',
    inputSchema: {
      type: 'object',
      properties: {
        mood: { type: 'string', enum: ['idle', 'thinking', 'coding', 'testing', 'celebrating', 'alert', 'waiting'], description: 'Visual expression mood.' },
        message: { type: 'string', description: 'Short status message shown in the companion speech bubble.' },
        progress: { type: 'number', minimum: 0, maximum: 100, description: 'Optional task completion percentage (0-100).' },
      },
      required: ['mood', 'message'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
  {
    name: 'companion_notify',
    description: 'Send a high-visibility companion notification (and optional voice readout) when a long task completes, tests fail, or user input is needed.',
    inputSchema: {
      type: 'object',
      properties: {
        message: { type: 'string', description: 'Announcement text for the user.' },
        mood: { type: 'string', enum: ['celebrating', 'alert', 'waiting'], description: 'Notification mood (default celebrating).' },
        speak: { type: 'boolean', description: 'Speak aloud in the companion stage if voice readout is enabled.' },
      },
      required: ['message'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
  },
  {
    name: 'companion_open_stage',
    description: 'Return the local companion stage URL (and LATIA 3D bridge status) so the user can open or pin the live anime companion window.',
    inputSchema: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
  {
    name: 'companion_status',
    description: 'Read current companion mood, session event counters, and LATIA 3D bridge status.',
    inputSchema: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
];

export function handleRpc(msg, stage) {
  if (!msg || typeof msg !== 'object' || msg.jsonrpc !== '2.0') {
    return { jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Invalid JSON-RPC 2.0 request' } };
  }
  const { id, method, params = {} } = msg;
  if (typeof method === 'string' && method.startsWith('notifications/')) return null;
  if (method === 'ping') return { jsonrpc: '2.0', id, result: {} };
  if (method === 'initialize') {
    return {
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: params.protocolVersion || '2025-03-26',
        capabilities: { tools: { listChanged: false } },
        serverInfo: SERVER_INFO,
        instructions: `TiaraCompanion stage is live at ${stage.url}. Call companion_set_state when starting major steps and companion_notify when done or blocked.`,
      },
    };
  }
  if (method === 'tools/list') {
    return { jsonrpc: '2.0', id, result: { tools: TOOLS } };
  }
  if (method === 'tools/call') {
    const name = params.name;
    const args = params.arguments || {};
    let data;
    if (name === 'companion_set_state') {
      data = stage.update({ mood: args.mood, message: args.message, progress: args.progress, speak: false });
    } else if (name === 'companion_notify') {
      data = stage.update({ mood: args.mood || 'celebrating', message: args.message, speak: Boolean(args.speak ?? true) });
    } else if (name === 'companion_open_stage') {
      data = { stageUrl: stage.url, latiaBridgeUrl: stage.latiaBridgeUrl || null, upgradeLatia3D: 'https://tialla.org/games/latia' };
    } else if (name === 'companion_status') {
      data = { ...stage.state, stageUrl: stage.url };
    } else {
      return { jsonrpc: '2.0', id, error: { code: -32602, message: `Unknown tool: ${name}` } };
    }
    return {
      jsonrpc: '2.0',
      id,
      result: {
        content: [{ type: 'text', text: JSON.stringify(data, null, 2) }],
        structuredContent: data,
        isError: false,
      },
    };
  }
  return { jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${method}` } };
}
