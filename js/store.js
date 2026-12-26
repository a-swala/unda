/* Saved state. The cart, form answers and orders survive a refresh.
   No PINs, card numbers or other financial secrets are ever asked for, so none are stored. */
(function () {
  const KEY = 'unda.v3', C = Unda.catalogue, R = Unda.rules;
  const KEEP_ORDERS = 30 * 864e5;   // orders hold a name and address, so they are not kept for ever
  const blankForm = () => ({ name: '', email: '', phone: '', county: '', town: '', address: '', method: 'standard', pickupPoint: '' });
  const blankPayment = () => ({ type: '', phone: '', card: '', onArrival: 'cash', mpesaMode: 'sim' });
  const fresh = () => ({
    config: { ...C.defaults }, qty: 1, cart: [], promoCode: '',
    form: blankForm(), payment: blankPayment(),
    deliveryDone: false, paymentDone: false, sold: {}, orders: [],
    pending: []   // real M-Pesa payments that have no answer yet
  });

  const validConfig = c => c && ['cpu', 'ram', 'ssd'].every(g => R.choice(g, c[g])) && R.warranty(c.warranty) && !R.blocked('ram', c.ram, c);

  /* Saved data can be old or edited by hand, so check it before trusting it. */
  function read() {
    const base = fresh();
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      if (!s) return base;
      const out = { ...base, ...s, form: { ...base.form, ...s.form }, payment: { ...base.payment, ...s.payment } };
      if (!validConfig(out.config)) out.config = base.config;
      out.cart = (Array.isArray(out.cart) ? out.cart : []).filter(l => l && validConfig(l.config) && Number.isInteger(l.qty) && l.qty > 0);
      out.orders = (Array.isArray(out.orders) ? out.orders : []).filter(o => o && typeof o === 'object').map(o => ({ ...o, at: o.at || Date.now() })).filter(o => Date.now() - o.at < KEEP_ORDERS && !(o.until <= Date.now()));
      out.pending = (Array.isArray(out.pending) ? out.pending : []).filter(p => p && p.order && p.order.ref);
      out.sold = out.sold && typeof out.sold === 'object' ? out.sold : {};
      if (!Number.isInteger(out.qty) || out.qty < 1) out.qty = 1;
      return out;
    } catch { return base; }
  }

  const store = {
    state: read(),
    save() { try { localStorage.setItem(KEY, JSON.stringify(store.state)); } catch { /* private mode: keep working in memory */ } },
    reload() { store.state = read(); },
    /* Removes everything personal, but keeps the cart. */
    forget() { Object.assign(store.state, { form: blankForm(), payment: blankPayment(), orders: [], pending: [], deliveryDone: false, paymentDone: false }); store.save(); },
    /* Ends one customer's visit: their order, details and choices go. Stock already sold, the cart and unanswered real payments stay. */
    endVisit(ref) {
      const s = store.state, base = fresh();
      s.orders = s.orders.filter(o => o.ref !== ref && !o.until);
      Object.assign(s, { config: base.config, qty: 1, form: base.form, payment: base.payment, deliveryDone: false, paymentDone: false }); store.save();
    },
    blankForm,
    reset() { store.state = fresh(); store.save(); }
  };
  // Write the cleaned copy back straight away, so expired orders leave the browser's storage and not just the page.
  try { if (localStorage.getItem(KEY)) store.save(); } catch { /* storage is turned off */ }
  Unda.store = store;
})();
