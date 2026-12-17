// Everything the owner side shows: requests, clients, jobs, reviews, crew, IT, messages, settings
// (OwnerStore.reload + MessagesStore.load + OwnerPrefs.pull in the app). Same queries as the app.

import { api, auth, myUserId, viewOnly, checkOwner } from './api.js';
import { addDays, dayString, minutes, cents } from './util.js';

const subs = new Set();
export function onStore(fn) { subs.add(fn); return () => subs.delete(fn); }
function emit() { for (const fn of subs) { try { fn(); } catch (e) { console.error(e); } } }

/// The newest rows plus the extra ones (older rows still needing Jay), each once, newest first.
function mergeById(rows, extra) {
  const seen = new Set(rows.map((x) => x.id));
  const out = [...rows, ...extra.filter((x) => !seen.has(x.id))];
  return out.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
}

export const store = {
  requests: [], clients: [], jobs: [], reviews: [], crew: [], admins: [], messages: [],
  /// Profile photos (AvatarStore in the app): user id → a short-lived signed link; ownerId = Jay's sign-in.
  avatars: {}, ownerId: null,
  settings: null, loading: false, loaded: false, error: null, generation: 0, account: null,

  clear() {
    // loading too: a reload cut off here (its finally skips a stale generation) mustn't leave it set for good.
    Object.assign(this, { requests: [], clients: [], jobs: [], reviews: [], crew: [], admins: [], messages: [], avatars: {}, ownerId: null, settings: null, loaded: false, loading: false, error: null });
    this.generation++;
    emit();
  },

  async reload() {
    const me = myUserId();
    if (me !== this.account) { this.clear(); this.account = me; }
    const g = ++this.generation;
    this.loading = true; emit();
    try {
      const from = dayString(addDays(new Date(), -60));
      // Read alongside (OwnerStore.reload): a password that ran out while signed in makes every list below come back
      // empty (the server's role checks say no), which would look like the business was wiped. A failed read changes
      // nothing (the next reload reads again).
      const password = api.rpc('my_password_status').then((rows) => rows?.[0] || null, () => null);
      // Older than the window: unpaid jobs still owed for (done, or a deposit / part payment came in on a job that
      // wasn't cancelled), so a part-paid old visit doesn't drop out of Invoices; and cancelled ones with money in
      // that Jay hasn't marked Refunded or Kept yet (job.depositHeld; needs jobs.deposit_settled, migration 063). Requests and reviews: the newest 500
      // / 200, plus every one still waiting on Jay (open leads, unapproved reviews) however old, merged by id.
      const [r, c, j, v, o, ra, va] = await Promise.all([
        api.select('estimate_requests', 'select=*&order=created_at.desc&limit=500'),
        api.select('clients', 'select=*&order=name.asc'),
        api.select('jobs', `select=*&scheduled_date=gte.${from}&order=scheduled_date.asc`),
        api.select('reviews', 'select=*&order=created_at.desc&limit=200'),
        api.select('jobs', `select=*&or=(and(paid_at.is.null,status.neq.cancelled,or(status.eq.done,deposit.gt.0,amount_paid.gt.0)),and(status.eq.cancelled,deposit_settled.is.null,or(deposit.gt.0,amount_paid.gt.0,paid_at.not.is.null)))&scheduled_date=lt.${from}&order=scheduled_date.asc`),
        api.select('estimate_requests', 'select=*&status=in.(new,contacted,quoted)&order=created_at.desc'),
        api.select('reviews', 'select=*&approved=is.false&order=created_at.desc'),
      ]);
      const st = await password;
      if (g !== this.generation) return;
      if (st) auth.passwordStatus = st;
      // Expired: the account check moves to the expired-password screen instead of showing empty lists.
      if (st?.expired) { await checkOwner(); return; }
      Object.assign(this, { requests: mergeById(r, ra), clients: c, jobs: [...o, ...j], reviews: mergeById(v, va), error: null, loaded: true });
      emit();
      await Promise.all([this.reloadCrew(), this.loadMessages(), this.loadSettings(), this.loadAvatars()]);
    } catch (e) {
      if (g === this.generation) this.error = e.message;
    } finally {
      if (g === this.generation) { this.loading = false; emit(); }
    }
  },

  /// Every profile photo there is (avatars/<user id>.jpg, team only) with links signed for an hour; links are signed
  /// again on every reload (opening the page, Refresh, coming back to the window), before they run out.
  async loadAvatars() {
    const g = this.generation;
    try {
      const files = ((await api.listAvatars()) || []).filter((f) => f.name?.endsWith('.jpg'));
      const signed = await api.signAvatars(files.map((f) => f.name));
      let ownerId = null;
      try { ownerId = await api.rpc('owner_user_id'); } catch { /* Jay's id is only needed for IT's view of his row */ }
      if (g !== this.generation) return;
      const out = {};
      for (const [name, url] of Object.entries(signed)) out[name.replace(/\.jpg$/, '')] = url;
      this.avatars = out;
      this.ownerId = ownerId;
      emit();
    } catch { /* no photos: initials show */ }
  },

  async reloadCrew() {
    try { this.crew = await api.rpc('crew_list'); } catch { /* own request: a failure doesn't hide the jobs */ }
    try { this.admins = await api.rpc('admin_list'); } catch { /* same */ }
    emit();
  },

  async loadMessages() {
    try { this.messages = await api.select('crew_messages', 'select=*&order=created_at.desc,id.desc'); emit(); } catch { /* shown as empty */ }
  },

  /// Jay's own owner_settings row (an IT admin has none of Jay's: their look stays on this computer, as in the app).
  async loadSettings() {
    if (auth.isAdmin) return;
    try {
      const rows = await api.select('owner_settings', 'select=theme,match_look,appearance,crew_sees,messages,pay_link,pay_venmo,pay_cash_app,pay_zelle');
      this.settings = rows[0] || null;
      emit();
    } catch { /* keep the device look */ }
  },

  client(id) { return this.clients.find((c) => c.id === id) || null; },
  jobsOn(day) {
    const s = dayString(day);
    return this.jobs.filter((j) => j.scheduled_date === s && j.status !== 'cancelled').sort((a, b) => {
      const x = minutes(a.start_time), y = minutes(b.start_time);
      if (x !== null && y !== null && x !== y) return x - y;
      if ((x !== null) !== (y !== null)) return x !== null ? -1 : 1;
      if (a.route_order && b.route_order && a.route_order !== b.route_order) return a.route_order - b.route_order;
      if (!!a.route_order !== !!b.route_order) return a.route_order ? -1 : 1;
      return (this.client(a.client_id)?.name || '').localeCompare(this.client(b.client_id)?.name || '');
    });
  },
  jobsFor(clientId) { return this.jobs.filter((j) => j.client_id === clientId).sort((a, b) => b.scheduled_date.localeCompare(a.scheduled_date)); },
  get newRequestCount() { return this.requests.filter((r) => r.status === 'new').length; },
  get pendingReviewCount() { return this.reviews.filter((r) => !r.approved).length; },
  memberName(id) {
    return this.crew.find((c) => c.user_id === id)?.name || this.admins.find((a) => a.user_id === id)?.name || 'Someone';
  },
  isAdminId(id) { return this.admins.some((a) => a.user_id === id); },

  // MARK: changes (each refused while View only is on: api.update/rpcWrite throw)

  /// The request as the lists hold it now: a reload while a sheet was open replaced the object the sheet keeps.
  sameRequests(r) { return [...new Set([r, this.requests.find((x) => x.id === r.id)])].filter(Boolean); },
  async setRequestStatus(r, status) {
    await api.update('estimate_requests', r.id, { status });
    for (const x of this.sameRequests(r)) x.status = status;
    emit();
  },
  /// Jay opened a request: stop its follow-up pushes. Skipped quietly while View only is on.
  async markSeen(r) {
    if (r.seen_at || viewOnly.on || auth.isDemoLogin) return;
    const now = new Date().toISOString();
    try {
      await api.update('estimate_requests', r.id, { seen_at: now });
      for (const x of this.sameRequests(r)) x.seen_at = now;
      emit();
    } catch { /* next time */ }
  },
  async setJobStatus(job, status) {
    // Leaving "cancelled": the refunded/kept choice no longer applies; a refunded deposit went back, so it's cleared too.
    const patch = { status };
    if (job.status === 'cancelled' && status !== 'cancelled' && job.deposit_settled) {
      patch.deposit_settled = null;
      if (job.deposit_settled === 'refunded') Object.assign(patch, { deposit: null, deposit_at: null, deposit_method: null });
    }
    await api.update('jobs', job.id, patch); await this.reload();
  },
  /// A cancelled job with money in (OwnerStore.settleDeposit): 'refunded' or 'kept' takes it out of Unpaid (kept
  /// moves it to Paid); null puts it back as held.
  async settleDeposit(job, outcome) { await api.update('jobs', job.id, { deposit_settled: outcome }); await this.reload(); },
  async setReviewApproved(rv, approved) { await api.update('reviews', rv.id, { approved }); rv.approved = approved; emit(); },
  async sendTeam(toIds, body) { await api.rpcWrite('team_send', { to_ids: toIds, p_body: body.trim() }); await this.loadMessages(); },
  async sendCrew(toIds, body) { await api.rpcWrite('crew_send', { to_ids: toIds, p_body: body.trim() }); await this.loadMessages(); },
  /// Jay opened Messages: his notices (password reminders) are read (MessagesStore.markNoticesRead), so the envelope
  /// clears. Skipped quietly while View only is on, like markRead.
  async markNoticesRead(me) {
    if (viewOnly.on || auth.isDemoLogin) return;
    if (!this.messages.some((m) => m.kind === 'notice' && m.employee_id === me && !m.read_at)) return;
    try { await api.rpcWrite('mark_my_notices_read'); await this.loadMessages(); } catch { /* best effort */ }
  },
  /// Marks read only the given messages (the ones a thread showed), not anything that came in since (crew_mark_read_ids).
  async markRead(employee, ids) {
    if (viewOnly.on || !ids?.length) return;
    try { await api.rpcWrite('crew_mark_read_ids', { p_employee: employee, p_ids: ids }); await this.loadMessages(); } catch { /* best effort */ }
  },
  emit,
};

// MARK: money (Job in App/Models.swift)

export const job = {
  /// The job as it goes on paper (Job.onPaper): add-ons without a name left out and every amount in whole cents, so
  /// the printed invoice, the list, Still owed and the text message all show the same numbers.
  onPaper: (j) => ({
    ...j,
    price: j.price == null ? j.price : cents(j.price),
    add_ons: (j.add_ons || []).filter((a) => (a.name || '').trim()).map((a) => ({ ...a, name: a.name.trim(), price: cents(a.price) })),
    deposit: j.deposit == null ? j.deposit : cents(j.deposit),
    amount_paid: j.amount_paid == null ? j.amount_paid : cents(j.amount_paid),
  }),
  addOnsTotal: (j) => (j.add_ons || []).reduce((s, a) => s + Number(a.price || 0), 0),
  total: (j) => cents(Number(j.price || 0) + job.addOnsTotal(j)),
  isPaid: (j) => !!j.paid_at,
  received(j) {
    if (j.amount_paid == null && j.paid_at) return Math.max(job.total(j), Number(j.deposit || 0));
    return Number(j.deposit || 0) + Number(j.amount_paid || 0);
  },
  finalPayment: (j) => j.amount_paid != null ? Number(j.amount_paid) : (j.paid_at ? Math.max(job.total(j) - Number(j.deposit || 0), 0) : 0),
  /// Nothing is billed for a cancelled job: what came in is held, refunded or kept, never owed on.
  balanceDue: (j) => j.status === 'cancelled' ? 0 : cents(Math.max(job.total(j) - job.received(j), 0)),
  /// Cancelled with money in that Jay hasn't marked Refunded or Kept: it stays in Invoices → Unpaid.
  depositHeld: (j) => j.status === 'cancelled' && job.received(j) > 0 && !j.deposit_settled,
  /// An invoice: done, or money came in. A cancelled job only while that money is held or was kept.
  isInvoice: (j) => j.status === 'cancelled'
    ? job.received(j) > 0 && j.deposit_settled !== 'refunded'
    : j.status === 'done' || job.received(j) > 0,
  /// Listed under Unpaid: not paid in full, or cancelled with money still held.
  invoiceUnpaid: (j) => j.status === 'cancelled' ? job.depositHeld(j) : !j.paid_at,
  /// "Canceled · $20.00 deposit held" / "Canceled · deposit kept" / "Canceled · refunded"; null unless cancelled with money in.
  cancelNote(j) {
    if (j.status !== 'cancelled' || !(job.received(j) > 0)) return null;
    if (j.deposit_settled === 'kept') return 'Canceled · deposit kept';
    if (j.deposit_settled === 'refunded') return 'Canceled · refunded';
    const amount = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(job.received(j));
    return `Canceled · ${amount}${j.amount_paid == null && !j.paid_at ? ' deposit' : ''} held`;
  },
  /// A sendable invoice: priced and not cancelled.
  canSendInvoice: (j) => job.total(j) > 0 && j.status !== 'cancelled',
  invoiceLabel: (j) => j.invoice_no ? `CGH-${j.invoice_no}` : 'Draft',
  payLabel(j) {
    const note = job.cancelNote(j);
    if (note) return note;
    if (j.paid_at) return 'Paid';
    if (job.received(j) > 0) return `Owes ${new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(job.balanceDue(j))}`;
    return 'Unpaid';
  },
};

export const request = {
  quoteTotal: (r) => r.quote_amount == null ? null : cents(Number(r.quote_amount) + (r.quote_add_ons || []).reduce((s, a) => s + Number(a.price || 0), 0)),
  quoteLabel: (r) => r.quote_no ? `Q-${r.quote_no}` : 'Draft',
  firstName: (n) => (n || '').split(' ')[0] || n,
};
