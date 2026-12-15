// Live look sync (App/LiveSync.swift): while Jay or IT is signed in and the window is open, one Supabase Realtime
// WebSocket (Phoenix protocol, no SDK) hears home_look / owner_settings changes and reloads them.

import { BACKEND } from './config.js';
import { auth, liveAccessToken } from './api.js';

const TOPIC = 'realtime:cgh-looks';
let ws = null, heartbeat = null, retry = null, ref = 0, generation = 0, handlers = {};

export function liveSync(h) { handlers = h; update(); document.addEventListener('visibilitychange', update); }

export function update() {
  const want = !document.hidden && auth.state === 'owner' && !auth.isDemoLogin;
  if (want && !ws) connect();
  if (!want) stop();
}

function stop() {
  generation++;
  clearInterval(heartbeat); heartbeat = null;
  clearTimeout(retry); retry = null;
  if (ws) { try { ws.close(); } catch { /* closed */ } }
  ws = null;
}

function send(event, topic, payload) {
  ref++;
  ws?.readyState === 1 && ws.send(JSON.stringify({ topic, event, payload, ref: String(ref) }));
}

async function connect() {
  stop();
  const gen = generation;
  const token = await liveAccessToken();
  if (!token || gen !== generation) return;
  const url = BACKEND.url.replace('https://', 'wss://') + `/realtime/v1/websocket?apikey=${encodeURIComponent(BACKEND.key)}&vsn=1.0.0`;
  const sock = new WebSocket(url);
  ws = sock;
  sock.onopen = () => {
    if (gen !== generation) return;
    send('phx_join', TOPIC, {
      config: { broadcast: { ack: false, self: false }, presence: { key: '' }, private: false,
        postgres_changes: ['home_look', 'owner_settings'].map((t) => ({ event: '*', schema: 'public', table: t })) },
      access_token: token,
    });
    heartbeat = setInterval(() => send('heartbeat', 'phoenix', {}), 25000);
  };
  sock.onmessage = (e) => {
    if (gen !== generation) return;
    let msg; try { msg = JSON.parse(e.data); } catch { return; }
    const status = msg.payload?.status;
    if (msg.event === 'postgres_changes') {
      const table = msg.payload?.data?.table;
      if (table === 'home_look') handlers.homeLook?.();
      if (table === 'owner_settings') handlers.ownerSettings?.();
    } else if ((msg.event === 'phx_reply' && status === 'error') || msg.event === 'phx_error' || msg.event === 'phx_close'
      || (msg.event === 'system' && status === 'error')) {
      drop(gen);
    }
  };
  sock.onclose = () => { if (gen === generation) drop(gen); };
}

function drop(gen) {
  if (gen !== generation) return;
  clearInterval(heartbeat); heartbeat = null;
  const old = ws;
  ws = null;
  if (old && old.readyState <= 1) { try { old.close(); } catch { /* closed */ } }
  if (retry) return;
  // A short pause so a server that is down isn't asked again in a tight loop; then read what changed meanwhile.
  retry = setTimeout(() => {
    retry = null;
    if (gen !== generation) return;
    handlers.homeLook?.(); handlers.ownerSettings?.();
    update();
  }, 5000);
}
