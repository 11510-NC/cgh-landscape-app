// The customer pages: Home, Services, Free Estimate, FAQ (App/CustomerViews.swift, EstimateView.swift).

import { Business, Site } from './config.js';
import { pub } from './api.js';
import { homeLook } from './state.js';
import { h, fmt, formatPhone, toast } from './util.js';
import { heroArt, sceneCanvas, sceneFor } from './art.js';
import { icon } from './icons.js';

const sectionHead = (eyebrow, title, sub) => h('div.section-head', {},
  h('div.eyebrow', {}, eyebrow), h('h2.display', {}, title), sub ? h('p.sub', {}, sub) : null);

const NEWS_SEEN_KEY = 'cgh.newsSeen';

export function homePage() {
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
  loadNews(news);
  loadReviews(reviews);
  return page;
}

async function loadNews(slot) {
  let list;
  try { list = await pub.announcements(); } catch { return; }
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
}

async function loadReviews(slot) {
  let list = [];
  try { list = await pub.reviews(); } catch { /* the review card still shows */ }
  slot.appendChild(h('section', {}, list?.length ? [sectionHead('What Clients Say', '100+ clients, one reputation'),
    h('div.grid2', {}, list.slice(0, 6).map((r) => h('figure.card.review', {},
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
    const name = h('input', { required: true, maxlength: 80, autocomplete: 'name' });
    const town = h('input', { maxlength: 80 });
    const body = h('textarea', { required: true, rows: 5, maxlength: 1000 });
    const msg = h('p.note');
    const form = h('form.form', {
      onsubmit: async (e) => {
        e.preventDefault();
        if (homeLook.preview) { msg.textContent = 'This is a preview: nothing is sent.'; return; }
        try {
          await pub.sendReview({ name: name.value.trim(), town: town.value.trim() || null, rating, body: body.value.trim() });
          s.close(); toast('Thanks! Jay will see your review.');
        } catch (err) { msg.textContent = err.message; }
      },
    }, stars, h('label', {}, 'Your name', name), h('label', {}, 'Town (optional)', town), h('label', {}, 'Your review', body), msg,
    h('button.btn.lime.full', { type: 'submit' }, 'Send Review'));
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

export function faqPage() {
  return h('div.page', {},
    sectionHead('Good To Know', 'Frequently asked questions'),
    h('div.faq', {}, Site.faq.map(([q, a]) => h('details.card', {}, h('summary', {}, q), h('p', {}, a)))),
    h('div.card.contact', {}, h('p', {}, 'Still have a question? ', h('a', { href: Business.tel }, `Call ${Business.phoneDisplay}`), ' or ', h('a', { href: Business.sms }, 'text us'), '.')),
    h('p.credits', {}, `Made for ${Business.owner} by David Nicolas. Ask ${Business.owner} to put you in touch with David Nicolas.`));
}

// MARK: Free Estimate

const MAX_PHOTOS = 8;

/// Downscales a picked photo to a JPEG (longest side 1600 px) before upload, like the app's photo picker.
async function toJpeg(file) {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close?.();
  return await new Promise((res) => c.toBlob(res, 'image/jpeg', 0.8));
}

export function estimatePage(params) {
  const photos = [];
  const sel = (opts, value, placeholder) => h('select', { required: true },
    h('option', { value: '' }, placeholder), opts.map((o) => h('option', { value: o, selected: o === value }, o)));
  const name = h('input', { required: true, autocomplete: 'name', maxlength: 120 });
  const phone = h('input', { required: true, type: 'tel', autocomplete: 'tel', inputmode: 'tel', oninput: () => { phone.value = formatPhone(phone.value); } });
  const email = h('input', { type: 'email', autocomplete: 'email' });
  const service = sel(Site.formServices, params.get('service'), 'Pick a service');
  const town = sel(Site.formTowns, null, 'Pick your town');
  const heard = h('select', {}, h('option', { value: '' }, '—'), Site.heardAbout.map((o) => h('option', { value: o, selected: o === params.get('heard') }, o)));
  const message = h('textarea', { rows: 4, maxlength: 2000, placeholder: 'Anything we should know about the property?' });
  const thumbs = h('div.thumbs');
  const fileIn = h('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true, onchange: async () => {
    for (const f of fileIn.files) {
      if (photos.length >= MAX_PHOTOS) { toast(`Up to ${MAX_PHOTOS} photos.`); break; }
      try { photos.push(await toJpeg(f)); } catch { toast(`Couldn't read ${f.name}.`); }
    }
    fileIn.value = '';
    paintThumbs();
  } });
  const paintThumbs = () => {
    thumbs.replaceChildren(...photos.map((b, i) => {
      const url = URL.createObjectURL(b);
      return h('div.thumb', {}, h('img', { src: url, alt: `Photo ${i + 1}`, onload: () => URL.revokeObjectURL(url) }),
        h('button', { type: 'button', 'aria-label': 'Remove photo', onclick: () => { photos.splice(i, 1); paintThumbs(); } }, '✕'));
    }));
    addBtn.textContent = `Add Yard Photos (${photos.length}/${MAX_PHOTOS})`;
  };
  const addBtn = h('button.btn.ghost', { type: 'button', onclick: () => fileIn.click() }, `Add Yard Photos (0/${MAX_PHOTOS})`);
  const msg = h('p.note', { role: 'status' });
  const submit = h('button.btn.lime.full', { type: 'submit' }, 'Send My Request');
  // ?dry=1: the form checks everything but sends nothing (for testing without making a real request).
  const dry = params.get('dry') === '1';

  const form = h('form.form.card', {
    onsubmit: async (e) => {
      e.preventDefault();
      const digits = phone.value.replace(/\D/g, '').length;
      if (digits < 10) { msg.textContent = 'Please enter a 10-digit phone number.'; phone.focus(); return; }
      if (email.value.trim() && !email.value.includes('@')) { msg.textContent = 'That email doesn\'t look right.'; return; }
      if (homeLook.preview || dry) { msg.textContent = dry ? 'Test mode (dry=1): the request is complete and was not sent.' : 'This is a preview: nothing is sent.'; return; }
      submit.disabled = true; submit.textContent = 'Sending…'; msg.textContent = '';
      try {
        await pub.sendEstimate({ name: name.value, phone: phone.value, email: email.value, service: service.value, town: town.value,
          message: message.value, heardAbout: heard.value }, photos);
        form.replaceWith(h('div.card.sent', {}, h('div.big-check', {}, '✓'), h('h2.display', {}, 'Request sent'),
          h('p', {}, `Thanks, ${name.value.trim().split(' ')[0]}! Jay will get back to you soon — usually the same day if it's before 6pm.`),
          h('a.btn.lime', { href: Business.tel }, `Call ${Business.phoneDisplay}`)));
      } catch (err) {
        msg.textContent = err.status === 429 || /limit/i.test(err.message) ? 'Too many requests right now. Please call or text us instead.' : `Couldn't send: ${err.message}`;
        submit.disabled = false; submit.textContent = 'Send My Request';
      }
    },
  },
  h('label', {}, 'Name', name), h('label', {}, 'Phone', phone), h('label', {}, 'Email (optional)', email),
  h('label', {}, 'Service', service), h('label', {}, 'Town', town),
  h('label', {}, 'Tell us about the job (optional)', message),
  h('label', {}, 'How did you hear about us? (optional)', heard),
  h('div.photos', {}, h('div.label', {}, 'Yard photos (optional, up to 8)'), thumbs, addBtn, fileIn),
  msg, submit,
  h('p.fine', {}, 'Or call/text ', h('a', { href: Business.tel }, Business.phoneDisplay), '. Your details go only to CGH.'));

  return h('div.page', {}, sectionHead('Get In Touch', 'Free estimate, fast', 'Tell us what the property needs. Jay will get back to you with a real price.'), form);
}
