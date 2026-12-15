// The invoice page (App/Invoice.swift InvoiceDoc), as HTML to show and print. Amounts in whole cents; nameless
// add-ons left out (Job.onPaper).

import { Business, PAYMENT_METHODS } from './config.js';
import { job } from './store.js';
import { h, money, fmt, parseDay } from './util.js';

export function renderInvoice(j, client, pay) {
  const addOns = (j.add_ons || []).filter((a) => (a.name || '').trim());
  const onPaper = { ...j, add_ons: addOns };
  const total = job.total(onPaper), due = job.balanceDue(onPaper);
  const totals = [['Total', money(total), true]];
  if (Number(j.deposit) > 0) {
    const how = [PAYMENT_METHODS[j.deposit_method], j.deposit_at ? parseDay(j.deposit_at).toLocaleDateString([], { month: 'short', day: 'numeric' }) : null].filter(Boolean).join(', ');
    totals.push([`Deposit paid${how ? ` (${how})` : ''}`, '−' + money(j.deposit)]);
  }
  const fin = job.finalPayment(onPaper);
  if (fin > 0) totals.push([`Paid${j.payment_method ? ` (${PAYMENT_METHODS[j.payment_method]})` : ''}`, '−' + money(fin)]);
  const howToPay = [];
  if (due > 0 && pay) {
    if (pay.pay_link) howToPay.push(['Card', pay.pay_link]);
    if (pay.pay_venmo) howToPay.push(['Venmo', '@' + pay.pay_venmo]);
    if (pay.pay_cash_app) howToPay.push(['Cash App', '$' + pay.pay_cash_app]);
    if (pay.pay_zelle) howToPay.push(['Zelle', pay.pay_zelle]);
  }
  const toLines = [client?.address, client?.town, client?.phone, client?.email].filter((v) => (v || '').trim());
  return h('article.invoice', {},
    h('header.inv-head', {},
      h('img', { src: 'icons/logo.png', alt: 'CGH' }),
      h('div', {}, h('div.inv-title', {}, 'INVOICE'), h('div.inv-biz', {}, Business.name), h('div.inv-small', {}, `${Business.phoneDisplay} · ${Business.email}`))),
    h('div.inv-meta', {},
      h('div', {}, h('div.inv-label', {}, 'Bill to'), h('strong', {}, client?.name || 'Client'), toLines.map((l) => h('div', {}, l))),
      h('table.inv-facts', {},
        [['Invoice', job.invoiceLabel(j)], ['Issued', fmt.long(new Date())], ['Service date', fmt.long(parseDay(j.scheduled_date))]]
          .map(([k, v]) => h('tr', {}, h('td.inv-label', {}, k), h('td', {}, v))))),
    h('table.inv-lines', {},
      h('thead', {}, h('tr', {}, h('th', {}, 'Description'), h('th.num', {}, 'Amount'))),
      h('tbody', {},
        h('tr', {}, h('td', {}, j.service), h('td.num', {}, j.price != null ? money(j.price) : '—')),
        addOns.map((a) => h('tr', {}, h('td', {}, a.name), h('td.num', {}, money(a.price)))))),
    h('table.inv-totals', {},
      totals.map(([k, v, strong]) => h('tr' + (strong ? '.strong' : ''), {}, h('td', {}, k), h('td.num', {}, v))),
      h('tr.due', {}, h('td', {}, 'Balance due'), h('td.num', {}, due > 0 ? money(due) : 'Paid in full'))),
    howToPay.length ? h('div.inv-pay', {}, h('div.inv-label', {}, 'How to pay'), howToPay.map(([k, v]) => h('div', {}, h('strong', {}, k + ': '), v))) : null,
    h('p.inv-thanks', {}, 'Thank you for your business!'),
    h('footer.inv-foot', {}, `Questions about this invoice? Call or text ${Business.phoneDisplay} or email ${Business.email}.`));
}
