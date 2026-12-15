// Web Push on this browser (migration 51 + the web-push-key function): one push subscription per browser, signed up
// on the server for one or both audiences — customer (Deals & updates) and owner (Jay's / IT's alerts).

import { BACKEND } from './config.js';
import { api, auth } from './api.js';

export const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

async function publicKey() {
  const res = await fetch(`${BACKEND.url}/functions/v1/web-push-key`, { headers: { apikey: BACKEND.key } });
  if (!res.ok) throw new Error(`Couldn't get the notification key (${res.status}).`);
  return (await res.json()).publicKey;
}
const toBytes = (b64) => { const s = atob(b64.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64.length + 3) % 4)); return Uint8Array.from(s, (c) => c.charCodeAt(0)); };

async function registration() {
  return (await navigator.serviceWorker.getRegistration()) || navigator.serviceWorker.register('sw.js');
}
async function currentSub() { return (await (await registration()).pushManager.getSubscription()) || null; }

/// RPCs as the signed-in person for the owner audience, anonymous for the customer one.
const call = (fn, args, audience) => audience === 'owner' ? api.rpc(fn, args) : anonRpc(fn, args);
async function anonRpc(fn, args) {
  const res = await fetch(`${BACKEND.url}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: BACKEND.key, 'Content-Type': 'application/json' }, body: JSON.stringify(args) });
  const text = await res.text();
  if (!res.ok) { let m; try { m = JSON.parse(text).message; } catch { /* plain */ } throw new Error(m || `The server answered ${res.status}.`); }
  return text ? JSON.parse(text) : null;
}

/// On (signed up on the server for this audience), off, blocked (the browser's permission is off) or unsupported.
export async function pushState(audience) {
  if (!pushSupported()) return 'unsupported';
  pushPrepare().catch(() => {});
  if (Notification.permission === 'denied') return 'blocked';
  const sub = await currentSub().catch(() => null);
  if (!sub) return 'off';
  try { return (await call('web_push_registered', { p_endpoint: sub.endpoint, p_audience: audience }, audience)) ? 'on' : 'off'; }
  catch { return 'off'; }
}

/// Safari shows its "Allow notifications?" prompt (and lets a page subscribe) only when subscribe() is called straight
/// from the click, with nothing awaited before it. So the service worker and the server's key are made ready ahead
/// (pushPrepare, run when a switch is shown) and pushOn calls subscribe() first thing.
let warm = null, warming = null;
export function pushPrepare() {
  if (!pushSupported()) return Promise.resolve(null);
  warming ||= (async () => {
    await registration();
    const reg = await navigator.serviceWorker.ready;
    warm = { reg, key: toBytes(await publicKey()) };
    return warm;
  })().catch((e) => { warming = null; throw e; });
  return warming;
}

export async function pushOn(audience) {
  if (!pushSupported()) throw new Error("This browser can't show notifications.");
  // Not ready yet (a very quick click): get ready now; Chrome and Edge still allow it, Safari may need a second click.
  if (!warm) await pushPrepare();
  const { reg, key } = warm;
  let sub;
  try {
    sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  } catch (e) {
    if (Notification.permission === 'denied') throw new Error('Notifications are blocked for this site. Allow them in the browser\'s settings for this website, then try again.');
    // A subscription made with another key can't be reused: drop it and subscribe again.
    const old = await reg.pushManager.getSubscription();
    if (old && e.name === 'InvalidStateError') { await old.unsubscribe(); sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key }); }
    else throw new Error(`Couldn't turn notifications on (${e.name}: ${e.message})`);
  }
  if (Notification.permission !== 'granted') throw new Error("Notifications weren't allowed.");
  const j = sub.toJSON();
  await call('register_web_push', { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth, p_audience: audience }, audience);
}

export async function pushOff(audience) {
  const sub = await currentSub();
  if (!sub) return;
  await call('unregister_web_push', { p_endpoint: sub.endpoint, p_audience: audience }, audience);
  // The browser's subscription goes too once neither kind uses it.
  const other = audience === 'owner' ? 'customer' : 'owner';
  const otherOn = other === 'owner' ? (auth.state === 'owner' && await pushState('owner') === 'on') : await pushState('customer') === 'on';
  if (!otherOn) await sub.unsubscribe().catch(() => {});
}

/// Jay / IT: one test notification to this browser (the server checks it's signed up under their sign-in).
export async function pushTest() {
  const sub = await currentSub();
  if (!sub) throw new Error('Turn notifications on first.');
  await api.rpc('am_i_owner'); // renews the sign-in first if it's about to run out
  const res = await fetch(`${BACKEND.url}/functions/v1/web-push-key`, {
    method: 'POST',
    headers: { apikey: BACKEND.key, Authorization: `Bearer ${auth.session?.access_token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ test: sub.endpoint }),
  });
  const r = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(r.error || (r.problems || []).join(', ') || `The server answered ${res.status}.`);
}
