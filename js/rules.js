/* Business rules. Pure functions: they take data in, return answers, and never touch the page.
   Every price shown anywhere on the site comes from Unda.rules.price(). */
(function () {
  const C = Unda.catalogue;
  const choice = (group, id) => C.options[group].choices.find(c => c.id === id);
  const warranty = id => C.warranties.find(w => w.id === id);
  const kes = n => 'KES ' + Math.round(n).toLocaleString('en-KE');

  /* Rule 1: some parts are not sold together. Returns the reason, or '' when the choice is fine. */
  function blocked(group, id, config) {
    if (group !== 'ram') return '';
    const cpu = choice('cpu', config.cpu);
    if (id === '64' && cpu.tier === 5) return `Sold with ${C.brands[cpu.brand].upgrade}`;
    if (id === '8' && cpu.tier === 9) return `${cpu.name} comes with 16 GB or more`;
    return '';
  }

  /* Swapping AMD for Intel, or back, keeps the same level of processor, or the nearest one still in stock. */
  function cpuForBrand(brand, currentCpu, sold) {
    const tier = choice('cpu', currentCpu).tier, all = C.options.cpu.choices.filter(c => c.brand === brand);
    const near = [...all].sort((a, b) => Math.abs(a.tier - tier) - Math.abs(b.tier - tier));
    return (near.find(c => stockLeft(c.id, sold)) || near[0]).id;
  }

  /* Changing the processor can make the chosen memory invalid. Move it to the nearest size that works and say so. */
  function settle(config) {
    const next = { ...config };
    let note = '';
    if (blocked('ram', next.ram, next)) {
      const from = choice('ram', next.ram).name;
      next.ram = next.ram === '64' ? '32' : '16';
      note = `Memory changed from ${from} to ${choice('ram', next.ram).name} to work with ${choice('cpu', next.cpu).name}`;
    }
    return { config: next, note };
  }

  function configPrice(config) {
    return C.product.basePrice + ['cpu', 'ram', 'ssd'].reduce((sum, g) => sum + choice(g, config[g]).price, 0);
  }

  /* Rule 2: the warranty charge depends on the configuration. Rounded to the nearest KES 10. */
  function warrantyPrice(config, id = config.warranty) {
    return Math.round(configPrice(config) * warranty(id).rate / 10) * 10;
  }

  const unitPrice = config => configPrice(config) + warrantyPrice(config);
  const configKey = c => [c.cpu, c.ram, c.ssd, c.warranty].join('_');

  /* Rows that explain one laptop's price. */
  function extras(config) {
    const rows = ['cpu', 'ram', 'ssd'].map(g => ({ label: choice(g, config[g]).name + (g === 'ram' ? ' memory' : g === 'ssd' ? ' storage' : ''), amount: choice(g, config[g]).price }));
    rows.push({ label: warranty(config.warranty).name + ' warranty', amount: warrantyPrice(config) });
    return rows;
  }

  /* Rule 3: stock belongs to the processor board, so every cart line with that processor shares it. */
  const stockLeft = (cpu, sold) => Math.max(0, choice('cpu', cpu).stock - (sold[cpu] || 0));
  function roomFor(cpu, cart, sold, exceptKey) {
    const used = cart.filter(l => l.config.cpu === cpu && configKey(l.config) !== exceptKey).reduce((n, l) => n + l.qty, 0);
    return stockLeft(cpu, sold) - used;
  }

  /* ---- Dates, always worked out in Kenyan time ---- */
  function kenyaNow(now = new Date()) {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Nairobi', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(now).map(x => [x.type, x.value]));
    return { iso: `${p.year}-${p.month}-${p.day}`, hour: +p.hour };
  }
  const day = iso => new Date(iso + 'T12:00:00Z');
  const isHoliday = d => { const iso = d.toISOString().slice(0, 10); return C.holidays.includes(iso) || C.holidays.includes(iso.slice(5)); };
  function closed(d) {
    if (d.getUTCDay() === 0 || isHoliday(d)) return true;
    const before = new Date(d - 864e5);                       // a holiday on a Sunday moves to Monday
    return d.getUTCDay() === 1 && isHoliday(before);
  }
  function addWorkingDays(iso, n, alsoClosed = () => false) {
    const d = day(iso);
    while (n > 0) { d.setUTCDate(d.getUTCDate() + 1); if (!closed(d) && !alsoClosed(d)) n--; }
    return d;
  }
  const showDate = d => d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });

  const zoneOf = county => C.counties[county] ? C.counties[county][0] : null;

  /* What one delivery method costs and when it arrives, for one county. */
  function deliveryQuote(method, county, pickupPoint, now) {
    const m = C.delivery[method], today = kenyaNow(now);
    if (method === 'pickup') {
      const noSaturday = pickupPoint === 'kisumu' ? d => d.getUTCDay() === 6 : undefined;
      return { fee: 0, date: showDate(addWorkingDays(today.iso, m.days, noSaturday)), known: true };
    }
    const zone = zoneOf(county);
    if (!zone) return { fee: 0, known: false };
    if (!(zone in m.fees)) return { fee: 0, known: true, unavailable: `Express does not reach ${county} County yet` };
    const late = m.cutoffHour && (today.hour >= m.cutoffHour || closed(day(today.iso))) ? 1 : 0;
    return { fee: m.fees[zone], date: showDate(addWorkingDays(today.iso, m.days[zone] + late)), known: true };
  }

  /* ---- Promotions ---- */
  function checkPromo(raw, subtotal, method, now) {
    const code = String(raw || '').trim().toUpperCase();
    if (!code) return { ok: false, message: 'Enter a promo code first' };
    const p = Object.hasOwn(C.promos, code) ? C.promos[code] : null;
    if (!p) return { ok: false, message: `We don't have a code called ${code}. Check the spelling and try again` };
    if (p.ends && kenyaNow(now).iso > p.ends) return { ok: false, message: `${code} ended on ${day(p.ends).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })}` };
    if (p.over && subtotal <= p.over) return { ok: false, message: `${code} only works on orders over ${kes(p.over)}. Your subtotal is ${kes(subtotal)}` };
    if (p.type === 'delivery' && method === 'pickup') return { ok: false, message: `${code} is for delivery, and pickup is already free` };
    return { ok: true, code, promo: p, message: `${code} applied: ${p.text}` };
  }

  /* ---- The one price calculation ---- */
  function price({ cart, promoCode, method, county, pickupPoint, now }) {
    const subtotal = cart.reduce((sum, l) => sum + unitPrice(l.config) * l.qty, 0);
    const promo = promoCode ? checkPromo(promoCode, subtotal, method, now) : null;
    let discount = 0;
    if (promo && promo.ok) {
      if (promo.promo.type === 'percent') discount = Math.round(subtotal * promo.promo.value / 100);
      if (promo.promo.type === 'fixed') discount = Math.min(promo.promo.value, subtotal);
    }
    const quote = method ? deliveryQuote(method, county, pickupPoint, now) : { fee: 0, known: false };
    const known = quote.known && !quote.unavailable;
    let delivery = known ? quote.fee : 0, freeBecause = '';
    if (known && delivery > 0) {
      if (method === 'standard' && subtotal - discount > C.freeDeliveryOver) freeBecause = `Free over ${kes(C.freeDeliveryOver)}`;
      if (promo && promo.ok && promo.promo.type === 'delivery') freeBecause = promo.code;
      if (freeBecause) delivery = 0;
    }
    const total = subtotal - discount + delivery;
    const vat = Math.round(total * C.vatRate / (1 + C.vatRate));   // prices include VAT, so extract it
    return { subtotal, discount, delivery, deliveryFull: quote.fee, deliveryKnown: known, freeBecause, vat, total, promo, quote };
  }

  /* Rule 4: limits on how an order can be paid. */
  function paymentBlocked(id, total, method) {
    if (id === 'mpesa' && total > C.mpesaLimit) return `M-Pesa allows up to ${kes(C.mpesaLimit)} per payment`;
    if (id === 'cash' && method !== 'pickup' && total > C.cashOnDeliveryLimit) return `Riders can collect up to ${kes(C.cashOnDeliveryLimit)}. Pay online, or pick up instead`;
    return '';
  }
  const arrivalMpesaBlocked = total => total > C.mpesaLimit ? `Over the ${kes(C.mpesaLimit)} M-Pesa limit` : '';

  /* ---- Validation ---- */
  /* People write the same number many ways: 0712.., 712.., 254712.., +254 (0) 712.., 00254-712.., with spaces, dots or dashes.
     All of them become one standard form, +2547XXXXXXXX. Returns '' when it is not a Kenyan mobile number. */
  function phone(raw) {
    const t = String(raw || '').normalize('NFKC').replace(/[\s().\-\u2010-\u2015\u2212/_\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, '');
    const m = t.match(/^(?:(?:\+|00)?254)?0?([17]\d{8})$/);
    return m ? '+254' + m[1] : '';
  }
  // The part after +254, spaced for reading: 712 345 678.
  const phoneLocal = raw => phone(raw).slice(4).replace(/(...)(...)(...)/, '$1 $2 $3');
  const phoneText = raw => phone(raw) ? '+254 ' + phoneLocal(raw) : '';
  const PHONE_HELP = 'Check this number. After +254 it should have 9 digits and start with 7 or 1';

  function validateDelivery(f) {
    const e = {}, t = k => String(f[k] || '').trim();
    if (!t('name')) e.name = 'Enter your full name';
    else if (!/^[\p{L}\p{M}'’. -]+$/u.test(t('name'))) e.name = 'Use letters only in your name';
    else if (t('name').split(/\s+/).length < 2) e.name = 'Enter your first and last name';
    if (!t('email')) e.email = 'Enter your email address';
    else if (!/^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[^\s@.]{2,}$/.test(t('email'))) e.email = 'Enter a full email address, like jina@example.com';
    if (!t('phone')) e.phone = 'Enter your mobile number'; else if (!phone(f.phone)) e.phone = PHONE_HELP;
    if (!zoneOf(f.county)) e.county = 'Choose your county';
    if (!t('town')) e.town = 'Enter your town'; else if (!/\p{L}{2}/u.test(t('town'))) e.town = 'Enter the name of your town';
    if (!C.delivery[f.method]) e.method = 'Choose how you want to get your laptop';
    else if (f.method === 'pickup') { if (!C.pickupPoints.some(p => p.id === f.pickupPoint)) e.pickupPoint = 'Choose a pickup point'; }
    else {
      const q = zoneOf(f.county) ? deliveryQuote(f.method, f.county) : {};
      if (q.unavailable) e.method = q.unavailable + '. Choose standard delivery or pickup';
      if (!t('address')) e.address = 'Enter your delivery address';
      else if (t('address').length < 8) e.address = 'Add more detail, like the street, building and house number';
    }
    return e;
  }

  function validatePayment(p, total, method) {
    const e = {};
    if (!['mpesa', 'card', 'cash'].includes(p.type)) e.type = 'Choose how you want to pay';
    else if (paymentBlocked(p.type, total, method)) e.type = paymentBlocked(p.type, total, method);
    else if (p.type === 'mpesa' && !phone(p.phone)) e.mpesaPhone = String(p.phone || '').trim() ? PHONE_HELP : 'Enter the M-Pesa number to pay from';
    else if (p.type === 'card' && !C.testCards.some(c => c.id === p.card)) e.card = 'Choose a test card';
    else if (p.type === 'cash' && p.onArrival === 'mpesa' && arrivalMpesaBlocked(total)) e.type = 'This order is over the M-Pesa limit. Choose cash, or pay by card';
    return e;
  }

  Unda.rules = { choice, warranty, kes, blocked, cpuForBrand, settle, configPrice, warrantyPrice, unitPrice, configKey, extras, stockLeft, roomFor, kenyaNow, deliveryQuote, checkPromo, price, paymentBlocked, arrivalMpesaBlocked, phone, phoneLocal, phoneText, validateDelivery, validatePayment, zoneOf };
})();
