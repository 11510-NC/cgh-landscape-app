// The customer pages: Home, Services, Free Estimate, FAQ (App/CustomerViews.swift, EstimateView.swift).

import { Business, Site } from './config.js';
import { pub } from './api.js';
import { homeLook } from './state.js';
import { h, mount, fmt, formatPhone, toast } from './util.js';
import { heroArt, sceneCanvas, sceneFor } from './art.js';
import { icon } from './icons.js';
import { pushSupported, pushState, pushOn, pushOff } from './push.js';

const sectionHead = (eyebrow, title, sub) => h('div.section-head', {},
  h('div.eyebrow', {}, eyebrow), h('h2.display', {}, title), sub ? h('p.sub', {}, sub) : null);

const NEWS_SEEN_KEY = 'cgh.newsSeen';

// A notification click (#/home?news=1) asks for the News sheet once: the request is kept here and news=1 is taken out
// of the address, so later redraws of Home (look refresh, coming back to the window) don't open it again.
let newsAsked = false;
function takeNewsRequest(params) {
  if (params.get('news') !== '1') return;
  newsAsked = true;
  const [path, query = ''] = location.hash.split('?');
  const rest = new URLSearchParams(query); rest.delete('news');
  const q = rest.toString();
  history.replaceState(history.state, '', path + (q ? '?' + q : ''));
}

export function homePage(params = new URLSearchParams()) {
  takeNewsRequest(params);
  const news = h('div.news-slot');
  const reviews = h('div.reviews-slot');
  const p = homeLook.palette;
  const scene = sceneFor(p.look);
  const page = h('div.home', {},
    h('div.stripe-band', { 'aria-hidden': 'true' }),
    news,
    h('section.hero', {},
      heroArt(p),
      h('div.hero-inner', {},
        h('h1.display.hero-title', {}, (Site.heroTitleLines.join(' ') + ' ').toUpperCase(), h('span.accent', {}, Site.heroAccent.toUpperCase()), ' ', Site.heroTail.toUpperCase()),
        h('p.hero-sub', {}, Site.heroSub),
        h('div.hero-buttons', {},
          h('a.btn.lime', { href: Business.tel }, icon('phone', 20), `Call ${Business.phoneDisplay}`),
          h('a.btn.outline', { href: '#/estimate' }, 'Get a Free Estimate')),
        h('div.hero-pills', {}, Site.trustPills.map(([st, r]) => h('span.hero-pill', {}, h('strong', {}, st), ' ', r))),
        scene ? h('div.hero-scene', {}, sceneCanvas(scene, p, 150)) : null)),
    h('div.page', {},
      dealsInvite(),
      h('section', {}, sectionHead('Free Estimate', 'How it works'),
        h('div.grid2', {}, Site.steps.map(([t, x], i) => h('div.card.step', {}, h('span.step-no.display', {}, String(i + 1).padStart(2, '0')), h('div', {}, h('h3', {}, t), h('p', {}, x)))))),
      h('section', {}, sectionHead('Where We Work', Site.areaHead, Site.areaSub),
        h('div.towns', {}, Site.areaTowns.map(([t, st]) => h('div.town', {}, icon('pin', 18, 'pin'), h('strong', {}, t), h('small', {}, st))))),
      h('section', {}, sectionHead('For Businesses', Site.commercialHead, Site.commercialSub),
        h('div.card.dark', {}, h('p.row-icon', {}, icon('clock', 20), h('strong', {}, Site.responsePromise)), h('p.soft-on-dark', {}, Site.afterHours)),
        h('div.grid2.mt', {}, Site.commercialPoints.map(([t, x]) => h('div.card', {}, h('h3.row-icon', {}, icon('check', 20, 'tick'), t), h('p', {}, x))))),
      h('section', {}, sectionHead('About Us', Site.aboutHead),
        h('p.about', {}, Site.aboutText),
        h('div.stats', {}, Site.stats.map(([v, l]) => h('div.stat', {}, h('div.display', {}, v), h('small', {}, l.toUpperCase()))))),
      reviews,
      h('section', {}, sectionHead('Get In Touch', 'Free estimate, fast', 'Prefer to talk? Call now — we pick up.'),
        h('div.card.contact', {},
          h('a.big.row-icon', { href: Business.tel }, icon('phone', 22), Business.phoneDisplay),
          h('a.row-icon', { href: 'mailto:' + Business.email }, icon('mail', 20), Business.email),
          h('p.row-icon', {}, icon('clock', 20), h('span', {}, `Hours: ${Business.hours}`, h('br'), h('small', {}, Business.hoursNote))),
          h('a.btn.lime', { href: '#/estimate' }, 'Request a Free Estimate')))),
    h('footer.site-foot', {},
      h('strong', {}, `${Business.name} — Licensed & Insured`), h('div', {}, Business.regionLine), h('div', {}, `Follow us: ${Business.instagram}`)));
  loadNews(news, !!homeLook.preview);
  loadReviews(reviews);
  return page;
}

async function loadNews(slot, inPreview) {
  let list;
  try { list = await pub.announcements(); } catch { list = null; }
  // This Home was replaced while the news loaded: the page on screen answers a pending request.
  if (!slot.isConnected) return;
  const openNow = newsAsked && !inPreview; // Settings' preview of Home never answers it
  if (openNow) newsAsked = false;
  if (!list?.length) return;
  const newest = list[0];
  const unread = (localStorage.getItem(NEWS_SEEN_KEY) || '') < newest.created_at;
  const open = () => {
    localStorage.setItem(NEWS_SEEN_KEY, newest.created_at);
    btn.querySelector('.dot')?.remove();
    const list2 = h('div.news-list', {}, list.map((a) => h('div.card', {}, h('div.news-date', {}, fmt.stamp(a.created_at)), h('h3', {}, a.title), h('p', {}, a.body))));
    import('./util.js').then(({ sheet }) => sheet('News from CGH', list2));
  };
  const btn = h('button.news-strip', { onclick: open },
    icon('megaphone', 22, 'news-icon'),
    h('span.news-text', {}, h('small', {}, 'NEWS FROM CGH'), h('strong', {}, newest.title)),
    unread ? h('span.dot', { 'aria-label': 'New' }) : null, icon('chevron', 16, 'chev'));
  slot.appendChild(btn);
  if (openNow) open();
}

async function loadReviews(slot) {
  let list = [];
  try { list = await pub.reviews(); } catch { /* the review card still shows */ }
  slot.appendChild(h('section', {}, list?.length ? [sectionHead('What Clients Say', '100+ clients, one reputation'),
    h('div.grid2', {}, list.map((r) => h('figure.card.review', {},
      h('div.stars', { 'aria-label': `${r.rating} stars` }, '★'.repeat(r.rating) + '☆'.repeat(5 - r.rating)),
      h('blockquote', {}, `“${r.body}”`), h('figcaption', {}, `— ${r.name}${r.town ? ', ' + r.town : ''}`))))] : null,
    reviewCard()));
}

function reviewCard() {
  return h('section.card.dark.review-cta', {},
    h('div.eyebrow.on-dark', {}, 'Leave a Review'),
    h('h2.display', {}, 'Had us out? Tell us how we did'),
    h('div.stars.big', { 'aria-hidden': 'true' }, '★★★★★'),
    h('button.btn.lime.full', { onclick: openReviewForm }, 'Leave a Review'));
}

function openReviewForm() {
  import('./util.js').then(({ sheet }) => {
    let rating = 5;
    const stars = h('div.star-pick', {}, [1, 2, 3, 4, 5].map((n) => h('button', { type: 'button', 'aria-label': `${n} stars`, onclick: () => { rating = n; paint(); } }, '★')));
    const paint = () => [...stars.children].forEach((b, i) => b.classList.toggle('on', i < rating));
    paint();
    // Send stays off while sending, and for a name or review that's only spaces (as the app does).
    let sending = false;
    const check = () => { send.disabled = sending || !name.value.trim() || !body.value.trim(); };
    const name = h('input', { required: true, maxlength: 80, autocomplete: 'name', oninput: () => check() });
    const town = h('input', { maxlength: 80 });
    const body = h('textarea', { required: true, rows: 5, maxlength: 1000, oninput: () => check() });
    const msg = h('p.note');
    const send = h('button.btn.lime.full', { type: 'submit', disabled: true }, 'Send Review');
    const form = h('form.form', {
      onsubmit: async (e) => {
        e.preventDefault();
        if (sending || !name.value.trim() || !body.value.trim()) return;
        if (homeLook.preview) { msg.textContent = 'This is a preview: nothing is sent.'; return; }
        sending = true; check(); send.textContent = 'Sending…'; msg.textContent = '';
        try {
          await pub.sendReview({ name: name.value.trim(), town: town.value.trim() || null, rating, body: body.value.trim() });
          s.close(); toast('Thanks! Jay will see your review.');
        } catch (err) { msg.textContent = err.message; }
        sending = false; send.textContent = 'Send Review'; check();
      },
    }, stars, h('label', {}, 'Your name', name), h('label', {}, 'Town (optional)', town), h('label', {}, 'Your review', body), msg, send);
    const s = sheet('Leave a Review', form);
  });
}

export function servicesPage() {
  return h('div.page', {},
    sectionHead('What We Do', Site.servicesHead, Site.servicesSub),
    h('div.services-grid', {}, Site.services.map((s) => h('article.service' + (s.featured ? '.featured' : ''), {},
      h('div.service-top', {},
        h('span.service-tile', {}, icon(s.icon, 22)),
        s.featured ? h('span.ask-pill', {}, 'ASK ABOUT THIS') : null),
      h('h3', {}, s.title), h('p', {}, s.blurb),
      h('a.service-link', { href: `#/estimate?service=${encodeURIComponent(s.formChoice)}` }, 'Get a free estimate', icon('arrow', 16))))),
    h('p.services-foot', {}, Site.servicesFoot),
    h('a.btn.lime.services-call', { href: Business.tel }, icon('phone', 20), `Call ${Business.phoneDisplay}`));
}

const DEALS_ANSWERED_KEY = 'cgh.dealsAnswered';

/// Home's one-time "Get deals & updates?" (DealsInvite in the app): until it's answered here (Turn On or Not Now), and
/// only where the browser can show notifications and isn't signed up already. The switch itself is on FAQ.
function dealsInvite() {
  const slot = h('div.deals-invite-slot');
  if (localStorage.getItem(DEALS_ANSWERED_KEY) || !pushSupported() || homeLook.preview) return slot;
  const note = h('p.fine', { role: 'status' });
  const on = h('button.btn.lime', { type: 'button' }, 'Turn On');
  const later = h('button.link-btn.not-now', { type: 'button', onclick: () => { localStorage.setItem(DEALS_ANSWERED_KEY, 'later'); slot.replaceChildren(); } }, 'Not Now');
  const buttons = h('div.invite-buttons', {}, on, later);
  const card = h('div.card.deals-invite', {},
    h('h3.row-icon', {}, icon('bell', 22), 'Get deals & updates?'),
    h('p', {}, 'A notification now and then about seasonal services and specials. You can turn it off any time under FAQ.'),
    buttons, note);
  on.addEventListener('click', async () => {
    on.disabled = true; note.textContent = '';
    try {
      await pushOn('customer');
      localStorage.setItem(DEALS_ANSWERED_KEY, 'on');
      buttons.replaceWith(h('button.link-btn', { type: 'button', onclick: () => slot.replaceChildren() }, 'OK'));
      note.textContent = "You're on the list. Turn it off any time under FAQ.";
    } catch (e) { note.textContent = e.message; on.disabled = false; }
  });
  // Already signed up (on FAQ, or on an earlier visit): nothing to ask.
  pushState('customer').then((st) => {
    if (st === 'on') { localStorage.setItem(DEALS_ANSWERED_KEY, 'on'); return; }
    if (st !== 'unsupported') slot.replaceChildren(card);
  });
  return slot;
}

/// Deals & updates (DealsSwitch in the app): this browser gets CGH's announcements as notifications (Web Push,
/// customer audience). The switch shows what the server says, and turns off any time.
function dealsCard() {
  const sw = h('input', { type: 'checkbox', role: 'switch', 'aria-label': 'Deals & updates', disabled: true });
  const note = h('p.fine', { role: 'status' });
  const card = h('div.card.deals', {},
    h('div', {}, h('h3', {}, 'Deals & updates'),
      h('p', {}, 'Now and then a notification from CGH: seasonal services, specials and weather notices. Turn it off any time.'), note),
    h('label.switch', {}, sw));
  const show = async () => {
    const st = await pushState('customer');
    sw.checked = st === 'on';
    sw.disabled = st === 'unsupported';
    note.textContent = st === 'unsupported' ? "This browser can't show notifications. On iPhone, use the CGH app (its FAQ has the same switch)."
      : st === 'blocked' ? 'Notifications are blocked for this site: allow them in the browser\'s site settings, then turn this on.' : '';
  };
  sw.addEventListener('change', async () => {
    const want = sw.checked;
    sw.disabled = true;
    if (homeLook.preview) { note.textContent = 'This is a preview: nothing changes.'; sw.checked = !want; sw.disabled = false; return; }
    let said;
    try {
      if (want) await pushOn('customer'); else await pushOff('customer');
      localStorage.setItem(DEALS_ANSWERED_KEY, want ? 'on' : 'off');
      said = want ? "You're on the list. Turn it off here any time." : 'Turned off.';
    }
    catch (e) { said = e.message; }
    // show() puts the switch back to what the browser says; its own notes (blocked, unsupported) come first,
    // otherwise the result (or the reason it failed) stays.
    await show();
    if (!note.textContent) note.textContent = said;
  });
  if (pushSupported()) show(); else show();
  return card;
}

/// FAQ (FAQView): Deals & updates, questions that open, Call, credits.
export function faqPage() {
  return h('div.page.faq-page', {},
    sectionHead('Good To Know', 'Frequently asked questions'),
    dealsCard(),
    h('div.faq', {}, Site.faq.map(([q, a]) => h('details.card.faq-item', {},
      h('summary', {}, h('span', {}, q), icon('chevron', 20, 'faq-chev')),
      h('p', {}, a)))),
    h('a.btn.lime.full', { href: Business.tel }, icon('phone', 20), `Still have a question? Call ${Business.phoneDisplay}`),
    // Credits (CreditsSettings / CustomerCredits in the app): who made it and how to get one. No contact details on
    // purpose: people ask Jay to put them in touch.
    h('div.card.credits-card', {},
      h('div.credits-head', {},
        h('span.credits-tile', {}, icon('hammer', 26)),
        h('div', {}, h('h3', {}, `Made for ${Business.owner} by David Nicolas`),
          h('p.credits-sub', {}, `Designed and built for ${Business.name}`))),
      h('p', {}, `Want an app like this for your business? Ask ${Business.owner} to put you in touch with David Nicolas.`)));
}

// MARK: Free Estimate

const MAX_PHOTOS = 8;

/// Downscales a picked photo to a JPEG (longest side 2000 px, as PhotoPrep in the app) before upload, like the app's photo picker.
async function toJpeg(file) {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 2000 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close?.();
  return await new Promise((res) => c.toBlob(res, 'image/jpeg', 0.8));
}

const SAVED_KEY = 'cgh.savedCustomer';
const savedCustomer = () => { try { return JSON.parse(localStorage.getItem(SAVED_KEY) || 'null'); } catch { return null; } };

// The form's contents (EstimateDraft in the app): kept while the customer looks at other tabs or the page is redrawn
// (look refresh, coming back to the window), and cleared once sent.
const emptyFields = () => ({ name: '', phone: '', email: '', service: '', town: '', message: '', heard: '' });
// requestId: one per submission, kept across retries so a retry after a lost answer can't make a second request
// (api.sendEstimate); a new one once it's sent or the customer changes anything.
const newDraft = () => ({ f: emptyFields(), photos: [], loading: false, sending: false, sent: null, error: '', askedService: null, askedHeard: null, requestId: null });
const draft = newDraft();
let estimateView = null; // the Free Estimate page on screen, for photo loading and sending that finish later

/// The Free Estimate page (EstimateView): call bar, Welcome back, the form in three cards, Request Free Estimate.
export function estimatePage(params) {
  // Settings' preview gets a form of its own: it never touches the customer's draft.
  const d = homeLook.preview ? newDraft() : draft;
  // ?service= (a service card) and ?heard= (the App Clip link) fill in when the customer comes to this tab by the
  // link, not on a redraw of the page that's already showing (look refresh, back in the window), which would undo
  // their own choice.
  const redraw = d === draft && !!estimateView?.page.isConnected;
  for (const [key, asked, field] of [['service', 'askedService', 'service'], ['heard', 'askedHeard', 'heard']]) {
    // The truck decal's code says from=truck (printed before "Truck" was a choice). Anything that isn't one of the
    // form's choices is ignored: the server would refuse the whole request.
    let v = params.get(key) || (key === 'heard' && params.get('from') === 'truck' ? 'Truck' : null);
    if (v && !(key === 'heard' ? Site.heardAbout : Site.formServices).includes(v)) v = null;
    if (v && (!redraw || v !== d[asked])) { d.f[field] = v; d.requestId = null; } // a changed form is a new request
    d[asked] = v;
  }
  // ?dry=1: the form checks everything but sends nothing (for testing without making a real request).
  const dry = params.get('dry') === '1';
  const photos = d.photos;
  const field = (label, control) => h('label.field', {}, h('span.field-label', {}, label), control);
  const select = (opts, placeholder, required = true) => h('select', { required },
    h('option', { value: '' }, placeholder), opts.map((o) => h('option', { value: o }, o)));
  const name = h('input', { autocomplete: 'name', maxlength: 120, placeholder: 'Your name' });
  const phone = h('input', { type: 'tel', autocomplete: 'tel', inputmode: 'tel', maxlength: 40, placeholder: '(704) 555-0123', oninput: () => { phone.value = formatPhone(phone.value); check(); } });
  const service = select(Site.formServices, 'Choose a service');
  const town = select(Site.formTowns, 'Choose your town');
  const message = h('textarea', { rows: 4, maxlength: 2000, placeholder: "Size of the yard, what you'd like done, best time to reach you…" });
  const email = h('input', { type: 'email', autocomplete: 'email', maxlength: 200, placeholder: 'you@example.com' });
  const heard = select(Site.heardAbout, '— Select (optional) —', false);
  const fields = { name, phone, email, service, town, message, heard };
  for (const [k, el] of Object.entries(fields)) el.value = d.f[k];
  const save = () => { for (const [k, el] of Object.entries(fields)) d.f[k] = el.value; };
  const count = h('span.muted-count', {}, `0/${MAX_PHOTOS}`);
  const grid = h('div.photo-picks');
  const fileIn = h('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true, onchange: async () => {
    if (d.loading || d.sending) { fileIn.value = ''; return; }
    const files = [...fileIn.files];
    fileIn.value = '';
    // Send waits until every picked photo is ready (loadingPhotos in the app).
    d.loading = true; view().refresh();
    try {
      for (const f of files) {
        if (photos.length >= MAX_PHOTOS) { toast(`Up to ${MAX_PHOTOS} photos.`); break; }
        try { photos.push(await toJpeg(f)); d.requestId = null; } catch { toast(`Couldn't read ${f.name}.`); }
      }
    } finally { d.loading = false; view().refresh(); }
  } });
  const addTile = h('button.add-tile', { type: 'button', onclick: () => fileIn.click(), 'aria-label': 'Add yard photos' }, icon('camera', 26), h('span', {}, 'Add'));
  const locked = () => d.loading || d.sending;
  const paint = () => {
    grid.replaceChildren(...photos.map((b, i) => {
      const url = URL.createObjectURL(b);
      return h('div.pick', {}, h('img', { src: url, alt: `Yard photo ${i + 1}`, onload: () => URL.revokeObjectURL(url) }),
        h('button', { type: 'button', 'aria-label': 'Remove photo', disabled: locked(), onclick: () => { if (locked()) return; photos.splice(i, 1); d.requestId = null; paint(); } }, '✕'));
    }), ...(photos.length < MAX_PHOTOS ? [addTile] : []));
    addTile.classList.toggle('busy', locked());
    addTile.disabled = locked();
    count.textContent = `${photos.length}/${MAX_PHOTOS}`;
  };
  const msg = h('p.form-error', { role: 'alert' });
  const submit = h('button.btn.lime.full', { type: 'submit', disabled: true }, 'Request Free Estimate');
  // The server's limits (estimate_requests): name 120, phone 40, email 200, message 4000; an email needs a name, an @
  // and a dot in the part after it. problem() names the first field that's wrong, for the line above Send.
  const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
  const problem = () => {
    const n = name.value.trim(), p = phone.value.trim(), m = email.value.trim();
    if (!n || !p || phone.value.replace(/\D/g, '').length < 10 || !service.value || !town.value) return 'Name, phone (10 digits), service and town are needed.';
    if (n.length > 120) return 'Name: 120 characters at most.';
    if (p.length > 40) return 'Phone: 40 characters at most.';
    if (m.length > 200) return 'Email: 200 characters at most.';
    if (m && !EMAIL.test(m)) return 'Email: that doesn\'t look like an email address (name@example.com).';
    if (message.value.trim().length > 4000) return 'What do you need done: 4000 characters at most.';
    return null;
  };
  const complete = () => problem() === null;
  // Typing while it sends doesn't turn Send back on.
  const check = () => { save(); submit.disabled = locked() || !complete(); };
  // Any change is a new submission (a new request id).
  const changed = () => { d.requestId = null; check(); };
  for (const el of [name, phone, service, town, email, message, heard]) { el.addEventListener('input', changed); el.addEventListener('change', changed); }

  const page = h('div.page.estimate-page', {});
  const fillFrom = (c, svc) => {
    name.value = c.name || ''; phone.value = c.phone || ''; email.value = c.email || '';
    if (Site.formTowns.includes(c.town)) town.value = c.town;
    if (svc && Site.formServices.includes(svc)) service.value = svc;
    welcome?.remove(); changed();
  };
  const saved = savedCustomer();
  // Welcome back only on an empty form (as the app): it would write over what's typed.
  const welcome = saved && saved.name && !d.f.name && !d.f.phone ? h('div.card.dark.welcome', {},
    h('h3', {}, `Welcome back, ${saved.name.split(' ')[0]}!`),
    saved.lastService ? h('p.soft-on-dark', {}, `Last time: ${saved.lastService}`) : null,
    saved.lastService ? h('button.btn.lime.full', { type: 'button', onclick: () => fillFrom(saved, service.value || saved.lastService) }, `Book ${saved.lastService} Again`) : null,
    h('div.welcome-links', {},
      h('button.link-btn.on-dark', { type: 'button', onclick: () => fillFrom(saved) }, 'Use my details'),
      h('button.link-btn.on-dark', { type: 'button', onclick: () => { localStorage.removeItem(SAVED_KEY); welcome.remove(); } }, 'Not me'))) : null;

  const form = h('form.estimate-form', {
    novalidate: true,
    onsubmit: async (e) => {
      e.preventDefault();
      if (locked()) return; // photos still being read, or already sending
      save();
      const why = problem();
      if (why) { d.error = why; view().refresh(); return; }
      if (homeLook.preview) { d.error = 'This is a preview: nothing is sent.'; view().refresh(); return; }
      d.sending = true; d.error = ''; view().refresh();
      // The submitted copy: the fields are off while it sends, and "Welcome back" is saved from this, not the page.
      const f = { name: d.f.name, phone: d.f.phone, email: d.f.email, service: d.f.service, town: d.f.town, message: d.f.message, heardAbout: d.f.heard };
      if (!d.requestId) d.requestId = crypto.randomUUID();
      try {
        // A copy: nothing on the page can change the list while it uploads.
        if (!dry) await pub.sendEstimate(f, photos.slice(), d.requestId);
        // A dry run keeps no test person for "Welcome back". Its own try: the request went in, so a full or blocked
        // localStorage mustn't turn that into "Couldn't send".
        if (!dry) {
          try { localStorage.setItem(SAVED_KEY, JSON.stringify({ name: f.name.trim(), phone: f.phone.trim(), email: f.email.trim(), town: f.town, lastService: f.service })); } catch { /* not remembered */ }
        }
        d.f = emptyFields(); photos.length = 0; d.sent = dry; d.requestId = null;
        d.sending = false;
        view().showSent();
      } catch (err) {
        d.error = `Couldn't send: ${err.status === 429 || /limit/i.test(err.message) ? 'too many requests right now.' : err.message} You can also call ${Business.phoneDisplay}.`;
        d.sending = false;
        view().refresh();
      }
    },
  },
  h('div.card.form-card', {}, field('Name', name), field('Phone', phone), field('Service Needed', service), field('Town', town), field('What do you need done?', message)),
  h('div.card.form-card', {}, field("Email (optional — we'll send a copy of your quote)", email), field('How did you hear about us? (optional)', heard)),
  h('div.card.form-card', {},
    h('div.photos-head', {}, h('strong', {}, 'Yard photos (optional)'), count),
    h('p.fine', {}, 'A few pictures help us quote faster.'), grid, fileIn),
  msg, submit,
  h('p.fine', {}, 'Name, phone, service and town are needed. Your photos are only seen by CGH.'));

  const sentCard = (wasDry) => h('div.card.dark.sent', {},
    icon('check', 48, 'sent-check'),
    h('h2.display', {}, "YOU'RE LOCKED IN!"),
    h('p.soft-on-dark', {}, wasDry ? 'Test mode (dry=1): nothing was sent.' : "Your estimate request is set. We'll be in touch soon."),
    h('a.btn.lime.full', { href: Business.tel }, icon('phone', 20), `Call ${Business.phoneDisplay}`),
    // The same address (dry=1 stays a dry run).
    h('button.btn.outline.full', { type: 'button', onclick: () => { d.sent = null; page.replaceWith(estimatePage(params)); } }, 'Send another request'));

  // This page's view of the draft; the page that's on screen now gets what finishes later.
  const self = {
    page,
    refresh() {
      paint();
      // Nothing can be edited while it sends: what's sent is what was on the form.
      for (const el of Object.values(fields)) el.disabled = d.sending;
      submit.disabled = locked() || !complete();
      submit.textContent = d.sending ? 'Sending…' : 'Request Free Estimate';
      msg.textContent = d.error;
    },
    showSent() { mount(page, sentCard(d.sent)); window.scrollTo(0, 0); },
  };
  const view = () => (d === draft && estimateView ? estimateView : self);
  if (d === draft) estimateView = self;

  if (d.sent !== null) self.showSent();
  else {
    mount(page,
      sectionHead('Get In Touch', 'Free estimate, fast', 'Tell us what the property needs. Prefer to talk? Call now — we pick up.'),
      h('a.call-bar', { href: Business.tel }, icon('phone', 22), h('strong', {}, Business.phoneDisplay), h('span', {}, 'Tap to call')),
      welcome, form);
    self.refresh();
  }
  return page;
}
