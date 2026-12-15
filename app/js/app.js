// The app shell: top bar with the five tabs (Home, Services, Free Estimate, FAQ, Owner), hash routing, the customer
// look, the owner look, live sync and the install prompt.

import { auth, onAuthChange, checkOwner, recheckPasswordExpiry } from './api.js';
import { homeLook, onLookChange } from './state.js';
import { applyCustomerPalette, palette } from './looks.js';
import { setArt } from './art.js';
import { store, onStore } from './store.js';
import { ownerLook, onOwnerLook } from './ownerlook.js';
import { liveSync, update as liveUpdate } from './live.js';
import { homePage, servicesPage, estimatePage, faqPage } from './customer.js';
import { ownerPage, rerender as ownerRerender } from './owner.js';
import { h, mount, closeAllSheets } from './util.js';
import { icon } from './icons.js';

const TABS = [['home', 'Home', 'home'], ['services', 'Services', 'leaf'], ['estimate', 'Free Estimate', 'doc'], ['faq', 'FAQ', 'help'], ['owner', 'Owner', 'person']];
const main = document.getElementById('main');
const nav = document.getElementById('tabs');
const bar = document.getElementById('topbar');

function route() {
  const raw = location.hash.replace(/^#\/?/, '') || defaultTab();
  const [pathPart, query = ''] = raw.split('?');
  const [tab, sub] = pathPart.split('/');
  return { tab: TABS.some(([k]) => k === tab) ? tab : 'home', sub, params: new URLSearchParams(query) };
}

/// Installed app (its own window, with or without the title-bar overlay): opens on the Owner tab, the way Jay uses
/// it. In a browser tab: Home.
function defaultTab() {
  const installed = window.matchMedia('(display-mode: standalone)').matches || window.matchMedia('(display-mode: window-controls-overlay)').matches;
  return installed ? 'owner' : 'home';
}

function ownerTabTitle() {
  if (auth.state === 'employee') return 'Crew';
  if (auth.state === 'owner') return auth.isAdmin ? 'IT' : 'Owner';
  return 'Owner';
}

let lastTab = null;
function render() {
  const { tab, sub, params } = route();
  mount(nav, TABS.map(([k, label, ic]) => h('a', { href: `#/${k}`, class: k === tab ? 'on' : '', 'aria-current': k === tab ? 'page' : null },
    icon(ic, 20, 'tab-icon'), h('span', {}, k === 'owner' ? ownerTabTitle() : label),
    k === 'owner' && auth.state === 'owner' && store.newRequestCount ? h('span.badge', {}, String(store.newRequestCount)) : null)));
  const isOwner = tab === 'owner';
  // "owner" only once signed in (Jay, IT or crew): the sign-in pages keep the site's paper look.
  document.body.dataset.tab = isOwner && (auth.state === 'owner' || auth.state === 'employee') ? 'owner' : (isOwner ? 'signin' : tab);
  const customer = !isOwner || auth.state !== 'owner';
  // Customer tabs: the seasonal look. The owner's sign-in pages keep the site's standard look.
  const p = homeLook.palette;
  applyCustomerPalette(document.body, isOwner ? palette('everyday', false) : p, homeLook.banner && !isOwner);
  bar.style.background = isOwner && auth.state === 'owner' ? 'var(--n-bar-live, #16243F)' : '';
  // Owner side with Match Customer Look: the look's art behind Jay's pages too (LookBackdrop in the app), white
  // on a dark page, in the look's colours on a light one.
  if (isOwner && auth.state === 'owner') ownerLook.apply(document.body);
  const ownerArt = isOwner && auth.state === 'owner' && ownerLook.followsLook;
  if (!isOwner) setArt(document.body, p.art, p);
  else if (ownerArt) setArt(document.body, homeLook.customerPalette.art, homeLook.customerPalette, ownerLook.dark);
  else setArt(document.body, null, p);
  let page;
  switch (tab) {
    case 'services': page = servicesPage(); break;
    case 'estimate': page = estimatePage(params); break;
    case 'faq': page = faqPage(); break;
    case 'owner': page = ownerPage(sub, params); break;
    default: page = homePage(params);
  }
  mount(main, h('div', { class: customer && !isOwner ? 'customer' : 'owner-wrap' }, page));
  if (isOwner && auth.state === 'owner') {
    const c = ownerLook.apply(document.body);
    bar.style.background = c.bar;
    document.querySelector('meta[name=theme-color]').content = c.bar;
  } else {
    document.querySelector('meta[name=theme-color]').content = homeLook.banner && !isOwner ? p.dark : '#16243F';
  }
  if (tab !== lastTab) { window.scrollTo(0, 0); lastTab = tab; }
  if (isOwner && auth.state === 'owner' && !store.loaded && !store.loading) store.reload();
}

/// Owner-side data changed: only the owner page redraws (customer pages don't depend on it).
function ownerChanged() {
  if (route().tab === 'owner') { ownerRerender(); refreshNav(); } else refreshNav();
}
function refreshNav() {
  const badge = nav.querySelector('a[href="#/owner"] .badge');
  const n = auth.state === 'owner' ? store.newRequestCount : 0;
  if (badge && !n) badge.remove();
  else if (n) {
    if (badge) badge.textContent = String(n);
    else nav.querySelector('a[href="#/owner"]')?.appendChild(h('span.badge', {}, String(n)));
  }
}

let settingsSeen = null;
onStore(() => {
  if (store.settings && store.settings !== settingsSeen) { settingsSeen = store.settings; ownerLook.fromServer(store.settings); }
  ownerChanged();
});
// A theme change redraws the owner page under any open sheet (sheets live on <body> and keep going).
onOwnerLook(() => { if (route().tab === 'owner') render(); });
onLookChange(() => {
  // A preview open in Settings draws itself; the page under it keeps going.
  if (homeLook.preview) return;
  if (route().tab === 'owner') { ownerRerender(); render(); } else render();
});
// Signed out (by hand, by the server, from another window) or the password ran out: sheets live on <body>, so close
// them, or a request's or client's details would stay on screen over the sign-in page.
const signedIn = () => auth.state === 'owner' || auth.state === 'employee';
let seenAuth = { epoch: auth.epoch, signedIn: signedIn() };
onAuthChange(() => {
  if (seenAuth.signedIn && (!signedIn() || auth.epoch !== seenAuth.epoch)) closeAllSheets();
  seenAuth = { epoch: auth.epoch, signedIn: signedIn() };
  if (auth.state !== 'owner') store.clear();
  liveUpdate();
  render();
});
window.addEventListener('hashchange', render);

// A notification was clicked while this window was open (sw.js): go to its page without reloading.
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('message', (e) => {
    const route = e.data?.cghRoute;
    if (typeof route === 'string' && route.startsWith('#/')) location.hash = route.slice(1);
  });
}

// Skip to content: move focus to the page without touching the hash (the hash is the route; #main isn't a page).
document.querySelector('.skip')?.addEventListener('click', (e) => { e.preventDefault(); main.focus(); });

// Back in the window: the business's look and Jay's lists may have changed on his phone, and the password may have
// run out meanwhile (checked first, so an expired account gets its page instead of empty lists).
document.addEventListener('visibilitychange', async () => {
  if (document.hidden) return;
  homeLook.refresh();
  await recheckPasswordExpiry();
  if (auth.state === 'owner' && store.loaded) store.reload();
});

window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); window.cghInstallPrompt = e; });
window.addEventListener('appinstalled', () => { window.cghInstallPrompt = null; });

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch((e) => console.warn('service worker', e));
}

render();
homeLook.refresh();
if (auth.session) checkOwner();
liveSync({ homeLook: () => homeLook.refresh(), ownerSettings: () => store.loadSettings() });
