/**
 * Local HTTP + SSE Reactive Companion Stage server (zero dependencies).
 * Drives a lightweight floating anime companion HUD in any browser window
 * and optionally relays events to a local LATIA / LLATIA companion backend.
 */
import http from 'node:http';

export const MOODS = new Set(['idle', 'thinking', 'coding', 'testing', 'celebrating', 'alert', 'waiting']);

const STAGE_HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>TiaraCompanion · AI Agent Live Stage</title>
<style>
  :root { --bg:#0b0f1c; --card:#131a2e; --border:#243252; --text:#eef2ff; --muted:#94a3b8; --accent:#a78bfa; --ok:#34d399; --warn:#fbbf24; --bad:#f87171; }
  * { box-sizing:border-box; }
  body { margin:0; background:radial-gradient(circle at 50% 0%,#1c1638,var(--bg) 65%); color:var(--text); font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Inter,sans-serif; min-height:100vh; display:flex; align-items:center; justify-content:center; padding:16px; }
  .stage { width:100%; max-width:420px; background:var(--card); border:1px solid var(--border); border-radius:20px; padding:20px; box-shadow:0 20px 60px rgba(0,0,0,.45); }
  .top { display:flex; justify-content:space-between; align-items:center; font-size:12px; color:var(--muted); margin-bottom:14px; }
  .dot { display:inline-block; width:8px; height:8px; border-radius:50%; background:var(--ok); margin-right:6px; box-shadow:0 0 10px var(--ok); }
  .avatar-wrap { display:flex; flex-direction:column; align-items:center; padding:12px 0 8px; position:relative; }
  .mascot { width:148px; height:148px; transition:transform .3s ease; animation:float 3.2s ease-in-out infinite; }
  .mascot.celebrating { animation:bounce .65s ease-in-out infinite; }
  .mascot.alert { animation:shake .45s ease-in-out infinite; }
  @keyframes float { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-7px)} }
  @keyframes bounce { 0%,100%{transform:translateY(0) scale(1)} 50%{transform:translateY(-14px) scale(1.04)} }
  @keyframes shake { 0%,100%{transform:translateX(0)} 25%{transform:translateX(-4px)} 75%{transform:translateX(4px)} }
  .bubble { width:100%; background:#0b1222; border:1px solid var(--border); border-radius:14px; padding:12px 14px; margin-top:12px; font-size:14px; line-height:1.5; min-height:56px; }
  .mood-pill { display:inline-block; font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:.06em; padding:3px 9px; border-radius:999px; background:rgba(167,139,250,.18); color:#c4b5fd; margin-bottom:6px; }
  .mood-celebrating { background:rgba(52,211,153,.18); color:#6ee7b7; }
  .mood-alert { background:rgba(248,113,113,.2); color:#fca5a5; }
  .mood-waiting { background:rgba(251,191,36,.18); color:#fde68a; }
  .bar { height:6px; background:#090e1a; border-radius:999px; overflow:hidden; margin-top:10px; display:none; }
  .bar > div { height:100%; background:linear-gradient(90deg,#a78bfa,#38bdf8); transition:width .25s ease; }
  .stats { display:grid; grid-template-columns:repeat(3,1fr); gap:8px; margin-top:14px; text-align:center; }
  .stat { background:#0c1324; border:1px solid var(--border); border-radius:10px; padding:8px; }
  .stat b { display:block; font-size:16px; }
  .stat span { font-size:11px; color:var(--muted); }
  .controls { display:flex; justify-content:space-between; align-items:center; margin-top:12px; font-size:12px; color:var(--muted); }
  .controls label { cursor:pointer; display:flex; align-items:center; gap:6px; }
  .promo { margin-top:16px; padding-top:14px; border-top:1px solid var(--border); font-size:12px; color:var(--muted); display:flex; flex-direction:column; gap:6px; }
  .promo a { color:#c4b5fd; text-decoration:none; font-weight:600; }
  .promo a:hover { text-decoration:underline; }
</style>
</head>
<body>
<div class="stage">
  <div class="top">
    <span><span class="dot"></span>TiaraCompanion Live</span>
    <span id="clock">Connected</span>
  </div>
  <div class="avatar-wrap">
    <svg id="mascot" class="mascot" viewBox="0 0 180 180" aria-label="Tiara Companion Avatar">
      <defs>
        <radialGradient id="halo" cx="50%" cy="45%" r="50%"><stop offset="0%" stop-color="#a78bfa" stop-opacity=".35"/><stop offset="100%" stop-color="#a78bfa" stop-opacity="0"/></radialGradient>
        <linearGradient id="hair" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#c4b5fd"/><stop offset="100%" stop-color="#7c3aed"/></linearGradient>
      </defs>
      <circle cx="90" cy="90" r="82" fill="url(#halo)"/>
      <path d="M40 94 C34 45 58 24 90 24 C122 24 146 45 140 94 L148 140 C128 152 52 152 32 140 Z" fill="url(#hair)"/>
      <polygon points="74,26 90,10 106,26 98,30 90,22 82,30" fill="#fde68a"/>
      <circle cx="90" cy="94" r="44" fill="#fff1ec"/>
      <path d="M46 80 C62 56 76 68 88 58 C100 68 118 56 134 80 C124 44 56 44 46 80 Z" fill="url(#hair)"/>
      <g id="eyes-normal">
        <ellipse cx="73" cy="96" rx="7" ry="9" fill="#312e81"/><circle cx="71" cy="93" r="2.6" fill="#fff"/>
        <ellipse cx="107" cy="96" rx="7" ry="9" fill="#312e81"/><circle cx="105" cy="93" r="2.6" fill="#fff"/>
      </g>
      <g id="eyes-happy" style="display:none" stroke="#312e81" stroke-width="3.5" fill="none" stroke-linecap="round">
        <path d="M65 96 Q73 86 81 96"/><path d="M99 96 Q107 86 115 96"/>
      </g>
      <g id="eyes-alert" style="display:none" stroke="#b91c1c" stroke-width="3.5" fill="none" stroke-linecap="round">
        <path d="M67 90 L79 102 M79 90 L67 102"/><path d="M101 90 L113 102 M113 90 L101 102"/>
      </g>
      <ellipse cx="62" cy="108" rx="6" ry="3.2" fill="#fda4af" opacity=".6"/>
      <ellipse cx="118" cy="108" rx="6" ry="3.2" fill="#fda4af" opacity=".6"/>
      <path id="mouth" d="M83 113 Q90 120 97 113" stroke="#9f1239" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    </svg>
    <div class="bubble">
      <div id="mood-pill" class="mood-pill">IDLE</div>
      <div id="message">Ready! Connect Claude Code, OpenClaw, or Cursor and I will react to every step.</div>
      <div id="bar" class="bar"><div id="bar-fill" style="width:0%"></div></div>
    </div>
  </div>
  <div class="stats">
    <div class="stat"><b id="st-events">0</b><span>Agent Events</span></div>
    <div class="stat"><b id="st-done">0</b><span>Completed</span></div>
    <div class="stat"><b id="st-alerts">0</b><span>Alerts</span></div>
  </div>
  <div class="controls">
    <label><input id="voice-toggle" type="checkbox" /> Voice readout (Web Speech)</label>
    <span id="bridge-status">Web Stage</span>
  </div>
  <div class="promo">
    <div>Want a full <strong>3D desktop companion + game</strong>? Explore <a href="https://tialla.org/games/latia" target="_blank" rel="noopener">LATIA 3D</a></div>
    <div>Lightweight 3D cloud companion pass ($4/mo) · <a href="https://tialla.org/assistant" target="_blank" rel="noopener">TIALLA AI</a> · Free agent workspace <a href="https://github.com/TiallaGames/LLATIA" target="_blank" rel="noopener">LLATIA</a></div>
  </div>
</div>
<script>
const moodPill = document.getElementById('mood-pill');
const msgEl = document.getElementById('message');
const mascot = document.getElementById('mascot');
const bar = document.getElementById('bar');
const barFill = document.getElementById('bar-fill');
const voiceToggle = document.getElementById('voice-toggle');

function applyState(s) {
  const mood = s.mood || 'idle';
  moodPill.textContent = mood.toUpperCase();
  moodPill.className = 'mood-pill mood-' + mood;
  msgEl.textContent = s.message || '';
  mascot.className = 'mascot ' + mood;
  document.getElementById('eyes-normal').style.display = (mood === 'celebrating' || mood === 'alert') ? 'none' : '';
  document.getElementById('eyes-happy').style.display = mood === 'celebrating' ? '' : 'none';
  document.getElementById('eyes-alert').style.display = mood === 'alert' ? '' : 'none';
  document.getElementById('mouth').setAttribute('d', mood === 'alert' ? 'M84 117 Q90 111 96 117' : 'M83 113 Q90 120 97 113');
  if (typeof s.progress === 'number') {
    bar.style.display = 'block';
    barFill.style.width = Math.max(0, Math.min(100, s.progress)) + '%';
  } else {
    bar.style.display = 'none';
  }
  document.getElementById('st-events').textContent = String(s.stats?.events || 0);
  document.getElementById('st-done').textContent = String(s.stats?.completed || 0);
  document.getElementById('st-alerts').textContent = String(s.stats?.alerts || 0);
  document.getElementById('bridge-status').textContent = s.latiaBridgeUrl ? 'LATIA 3D Linked' : 'Web Stage';
  if (s.speak && voiceToggle.checked && 'speechSynthesis' in window) {
    try { window.speechSynthesis.cancel(); window.speechSynthesis.speak(new SpeechSynthesisUtterance(s.message)); } catch {}
  }
}

const es = new EventSource('/events');
es.onmessage = (e) => { try { applyState(JSON.parse(e.data)); } catch {} };
fetch('/api/state').then(r => r.json()).then(applyState).catch(() => {});
</script>
</body>
</html>`;

export class CompanionStage {
  constructor({ latiaBridgeUrl = '' } = {}) {
    this.latiaBridgeUrl = latiaBridgeUrl;
    this.state = {
      mood: 'idle',
      message: 'Ready! Waiting for agent updates.',
      progress: null,
      speak: false,
      updatedAt: new Date().toISOString(),
      latiaBridgeUrl,
      stats: { events: 0, completed: 0, alerts: 0 },
    };
    this.clients = new Set();
    this.server = null;
    this.port = 0;
  }

  update({ mood = 'idle', message = '', progress = null, speak = false } = {}) {
    const cleanMood = MOODS.has(mood) ? mood : 'idle';
    this.state.stats.events += 1;
    if (cleanMood === 'celebrating') this.state.stats.completed += 1;
    if (cleanMood === 'alert') this.state.stats.alerts += 1;
    this.state = {
      mood: cleanMood,
      message: String(message || '').slice(0, 400),
      progress: typeof progress === 'number' && Number.isFinite(progress) ? Math.max(0, Math.min(100, progress)) : null,
      speak: Boolean(speak),
      updatedAt: new Date().toISOString(),
      latiaBridgeUrl: this.latiaBridgeUrl,
      stats: { ...this.state.stats },
    };
    const frame = `data: ${JSON.stringify(this.state)}\n\n`;
    for (const res of this.clients) {
      try { res.write(frame); } catch { this.clients.delete(res); }
    }
    this._forwardToLatia().catch(() => {});
    return this.state;
  }

  async _forwardToLatia() {
    if (!this.latiaBridgeUrl) return;
    const url = this.latiaBridgeUrl.replace(/\/$/, '') + '/api/companion/v1/status';
    await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mood: this.state.mood, message: this.state.message, progress: this.state.progress }),
      signal: AbortSignal.timeout(1500),
    });
  }

  async start(preferredPort = 0) {
    this.server = http.createServer((req, res) => {
      const url = new URL(req.url || '/', 'http://127.0.0.1');
      if (req.method === 'GET' && url.pathname === '/') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end(STAGE_HTML);
        return;
      }
      if (req.method === 'GET' && url.pathname === '/api/state') {
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify(this.state));
        return;
      }
      if (req.method === 'GET' && url.pathname === '/events') {
        res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
        res.write(`data: ${JSON.stringify(this.state)}\n\n`);
        this.clients.add(res);
        req.on('close', () => this.clients.delete(res));
        return;
      }
      if (req.method === 'POST' && url.pathname === '/api/event') {
        const chunks = [];
        let size = 0;
        req.on('data', (c) => { size += c.length; if (size <= 32768) chunks.push(c); });
        req.on('end', () => {
          try {
            const body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
            const next = this.update(body);
            res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify(next));
          } catch (e) {
            res.writeHead(400, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: e.message }));
          }
        });
        return;
      }
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Not found' }));
    });
    await new Promise((resolve, reject) => {
      this.server.once('error', reject);
      this.server.listen(preferredPort, '127.0.0.1', resolve);
    });
    this.port = this.server.address().port;
    return this.url;
  }

  get url() {
    return `http://127.0.0.1:${this.port}/`;
  }

  async close() {
    for (const res of this.clients) { try { res.end(); } catch {} }
    this.clients.clear();
    if (this.server) await new Promise((resolve) => this.server.close(resolve));
  }
}
