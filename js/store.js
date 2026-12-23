/* Saved state. The cart, form answers and orders survive a refresh.
   No PINs, card numbers or other financial secrets are ever asked for, so none are stored. */
(function () {
  const KEY = 'unda.v2', C = Unda.catalogue, R = Unda.rules;
  const fresh = () => ({
    config: { ...C.defaults }, qty: 1, cart: [], promoCode: '',
    form: { name: '', email: '', phone: '', county: '', town: '', address: '', method: 'standard', pickupPoint: '' },
    payment: { type: '', phone: '', card: '', onArrival: 'cash', mpesaMode: 'real' },
    deliveryDone: false, paymentDone: false, sold: {}, orders: []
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
      out.orders = Array.isArray(out.orders) ? out.orders : [];
      out.sold = out.sold && typeof out.sold === 'object' ? out.sold : {};
      if (!Number.isInteger(out.qty) || out.qty < 1) out.qty = 1;
      return out;
    } catch { return base; }
  }

  const store = {
    state: read(),
    save() { try { localStorage.setItem(KEY, JSON.stringify(store.state)); } catch { /* private mode: keep working in memory */ } },
    reload() { store.state = read(); },
    reset() { store.state = fresh(); store.save(); }
  };
  Unda.store = store;
})();
