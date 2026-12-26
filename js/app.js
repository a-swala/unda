/* The interface: draws each stage from the saved state and responds to what the customer does.
   Text typed by customers always goes through esc() before it reaches the page. */
(function () {
  const C = Unda.catalogue, R = Unda.rules, S = Unda.store, { kes } = R;
  const $ = (q, el = document) => el.querySelector(q);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const PATHS = {
    cart: '<circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/>',
    back: '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>', minus: '<path d="M5 12h14"/>', plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
    check: '<path d="M20 6 9 17l-5-5"/>', close: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>', alert: '<circle cx="12" cy="12" r="10"/><path d="M12 8v4"/><path d="M12 16h.01"/>',
    standard: '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.62l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>',
    express: '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>',
    pickup: '<path d="M3 9l1.5-6h15L21 9"/><path d="M4 9v11a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V9"/><path d="M3 9h18"/><path d="M9 21v-7h6v7"/>',
    mpesa: '<rect width="14" height="20" x="5" y="2" rx="2"/><path d="M12 18h.01"/>', card: '<rect width="20" height="14" x="2" y="5" rx="2"/><path d="M2 10h20"/>',
    cash: '<rect width="20" height="12" x="2" y="6" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/>',
    print: '<path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 9V3h12v6"/><rect x="6" y="14" width="12" height="7"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>'
  };
  // Brand marks, from Simple Icons. They belong to AMD and Intel and only say who makes each processor.
  const LOGOS = {
    amd: '<path d="M18.324 9.137l1.559 1.56h2.556v2.557L24 14.814V9.137zM2 9.52l-2 4.96h1.309l.37-.982H3.9l.408.982h1.338L3.432 9.52zm4.209 0v4.955h1.238v-3.092l1.338 1.562h.188l1.338-1.556v3.091h1.238V9.52H10.47l-1.592 1.845L7.287 9.52zm6.283 0v4.96h2.057c1.979 0 2.88-1.046 2.88-2.472 0-1.36-.937-2.488-2.747-2.488zm1.237.91h.792c1.17 0 1.63.711 1.63 1.57 0 .728-.372 1.572-1.616 1.572h-.806zm-10.985.273l.791 1.932H2.008zm17.137.307l-1.604 1.603v2.25h2.246l1.604-1.607h-2.246z"/>',
    intel: '<path d="M20.42 7.345v9.18h1.651v-9.18zM0 7.475v1.737h1.737V7.474zm9.78.352v6.053c0 .513.044.945.13 1.292.087.34.235.618.44.828.203.21.475.359.803.451.334.093.754.136 1.255.136h.216v-1.533c-.24 0-.445-.012-.593-.037a.672.672 0 0 1-.39-.173.693.693 0 0 1-.173-.377 4.002 4.002 0 0 1-.037-.606v-2.182h1.193v-1.416h-1.193V7.827zm-3.505 2.312c-.396 0-.76.08-1.082.241-.327.161-.6.384-.822.668l-.087.117v-.902H2.658v6.256h1.639v-3.214c.018-.588.16-1.02.433-1.299.29-.297.642-.445 1.044-.445.476 0 .841.149 1.082.433.235.284.359.686.359 1.2v3.324h1.663V12.97c.006-.89-.229-1.595-.686-2.09-.458-.495-1.1-.742-1.917-.742zm10.065.006a3.252 3.252 0 0 0-2.306.946c-.29.29-.525.637-.692 1.033a3.145 3.145 0 0 0-.254 1.273c0 .452.08.878.241 1.274.161.395.39.742.674 1.032.284.29.637.526 1.045.693.408.173.86.26 1.342.26 1.397 0 2.262-.637 2.782-1.23l-1.187-.904c-.248.297-.841.699-1.583.699-.464 0-.847-.105-1.138-.321a1.588 1.588 0 0 1-.593-.872l-.019-.056h4.915v-.587c0-.451-.08-.872-.235-1.267a3.393 3.393 0 0 0-.661-1.033 3.013 3.013 0 0 0-1.02-.692 3.345 3.345 0 0 0-1.311-.248zm-16.297.118v6.256h1.651v-6.256zm16.278 1.286c1.132 0 1.664.797 1.664 1.255l-3.32.006c0-.458.525-1.255 1.656-1.261zm7.073 3.814a.606.606 0 0 0-.606.606.606.606 0 0 0 .606.606.606.606 0 0 0 .606-.606.606.606 0 0 0-.606-.606zm-.008.105a.5.5 0 0 1 .002 0 .5.5 0 0 1 .5.501.5.5 0 0 1-.5.5.5.5 0 0 1-.5-.5.5.5 0 0 1 .498-.5zm-.233.155v.699h.13v-.285h.093l.173.285h.136l-.18-.297a.191.191 0 0 0 .118-.056c.03-.03.05-.074.05-.136 0-.068-.02-.117-.063-.154-.037-.038-.105-.056-.185-.056zm.13.099h.154c.019 0 .037.006.056.012a.064.064 0 0 1 .037.031c.013.013.012.031.012.056a.124.124 0 0 1-.012.055.164.164 0 0 1-.037.031c-.019.006-.037.013-.056.013h-.154Z"/>'
  };
  const logo = (n, cls = '') => `<svg class="logo l-${n} ${cls}" viewBox="${n === 'amd' ? '0 9 24 6' : '0 7 24 10'}" aria-hidden="true">${LOGOS[n]}</svg>`;
  const icon = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${PATHS[n]}</svg>`;

  const STAGES = [['cart', 'Cart'], ['delivery', 'Delivery'], ['payment', 'Payment'], ['review', 'Review']];
  // The parts the stage can move to. Where each one sits on the inside photo is in styles.css, under "Camera".
  const PARTS = { cpu: 'Processor', ram: 'Memory', ssd: 'Storage' };
  // Real photos of the laptop from different sides. The first and last are cut out, so the stage handles them itself.
  const VIEWS = [['outside', 'Front', 'outside'], ['lid', 'Lid', 'lid', 'The closed lid seen from above, with a Framework screwdriver resting on it'], ['bottom', 'Bottom', 'underside', 'The underside, with air vents, a long rubber foot and slots for port cards on both sides'], ['ports', 'Ports', 'ports', 'A back corner of the laptop with one port card taken out of its slot'], ['inside', 'Inside', 'inside']];
  const isPart = n => Object.hasOwn(PARTS, n);
  const brandOf = cpu => R.choice('cpu', cpu).brand;

  let server = null;   // details from the real M-Pesa server, once it answers
  const realPay = () => !!server && st().payment.type === 'mpesa' && st().payment.mpesaMode === 'real';
  let errors = {}, promoNote = null, view = 'outside', part = '', configNote = '', busy = false, flash = '';
  const st = () => S.state;
  const totals = () => R.price({ cart: st().cart, promoCode: st().promoCode, method: st().form.method, county: st().form.county, pickupPoint: st().form.pickupPoint });
  const say = t => { const l = $('#live'); l.textContent = ''; setTimeout(() => { l.textContent = t; }, 60); };
  let toastTimer;
  function toast(t) {
    const el = $('#toast'); el.textContent = t; el.hidden = false; say(t);
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.hidden = true; }, 3000);
  }
  const route = () => { const [name, id] = location.hash.replace(/^#\/?/, '').split('/'); let ref = id; try { ref = id && decodeURIComponent(id); } catch { /* a damaged link: use it as it is */ } return { name: name || 'build', id: ref }; };
  const go = name => { location.hash = '#/' + (name === 'build' ? '' : name); };

  /* ---------- Shared pieces ---------- */
  function header() {
    const n = st().cart.reduce((a, l) => a + l.qty, 0), here = route().name, at = STAGES.findIndex(s => s[0] === here);
    const can = { cart: true, delivery: st().cart.length > 0, payment: st().cart.length > 0 && st().deliveryDone, review: st().cart.length > 0 && st().deliveryDone && st().paymentDone };
    const steps = at < 0 ? '' : `<nav class="steps" aria-label="Checkout progress"><ol>${STAGES.map(([id, label], i) => {
      const mark = i < at ? icon('check') : i + 1;
      const inner = `<span class="mark">${mark}</span><span>${label}</span>`;
      return `<li class="${i < at ? 'done' : i === at ? 'now' : ''}">${i !== at && can[id] ? `<a href="#/${id}">${inner}</a>` : `<span class="step"${i === at ? ' aria-current="step"' : ''}>${inner}</span>`}</li>`;
    }).join('')}</ol></nav>`;
    $('#top').innerHTML = `<a class="brand" href="#/">Unda</a>${steps}<a class="cartlink" href="#/cart" aria-label="Cart, ${n} ${n === 1 ? 'laptop' : 'laptops'}">${icon('cart')}<span class="cartword">Cart</span><span class="count">${n}</span></a>`;
  }
  const configText = c => [R.choice('cpu', c.cpu).name, R.choice('ram', c.ram).name + ' memory', R.choice('ssd', c.ssd).name + ' storage', R.warranty(c.warranty).name + ' warranty'].join(', ');
  const stepper = (id, qty, max, label) => `<div class="stepper" role="group" aria-label="${label}">
      <button type="button" id="${id}-less" data-act="qty" data-id="${id}" data-by="-1" aria-label="One fewer" ${qty <= 1 ? 'disabled' : ''}>${icon('minus')}</button>
      <output aria-label="Quantity">${qty}</output>
      <button type="button" id="${id}-more" data-act="qty" data-id="${id}" data-by="1" aria-label="One more" ${qty >= max ? 'disabled' : ''}>${icon('plus')}</button></div>`;
  const err = k => `<p class="err" id="${k}-err" ${errors[k] ? '' : 'hidden'}>${icon('alert')}<span>${esc(errors[k])}</span></p>`;
  const row = (label, value, cls = '') => `<div class="${cls}"><dt>${label}</dt><dd>${value}</dd></div>`;
  const errorBox = () => { const n = Object.keys(errors).length; return n ? `<div class="notice bad" role="alert">${icon('alert')}<p>${n === 1 ? 'One thing needs fixing' : n + ' things need fixing'} before you continue. ${n === 1 ? "It's" : "They're"} marked below.</p></div>` : ''; };
  const flashBox = () => { const f = flash; flash = ''; return f ? `<div class="notice" role="alert">${icon('alert')}<p>${esc(f)}</p></div>` : ''; };

  function priceRows(t) {
    const delivery = !t.deliveryKnown ? '<span class="soft">Depends on your county</span>' : t.delivery === 0 && t.deliveryFull ? `<s>${kes(t.deliveryFull)}</s> KES 0` : kes(t.delivery);
    return row('Subtotal', kes(t.subtotal))
      + row('Discount' + (t.discount ? ` <span class="soft">${esc(t.promo.code)}</span>` : ''), t.discount ? '-' + kes(t.discount) : kes(0))
      + row('Delivery' + (t.freeBecause ? ` <span class="soft">${esc(t.freeBecause)}</span>` : ''), delivery)
      + row('Total to pay', kes(t.total), 'total')
      + row('VAT at 16%, already in the total', kes(t.vat), 'soft');
  }
  function lineRows(cart) {
    return cart.map(l => {
      const each = R.unitPrice(l.config);
      return `<div class="sumline"><p class="sumname">Framework Laptop 13 <span class="soft">${esc(configText(l.config))}</span></p><dl class="rows">
        ${row('Base price', kes(C.product.basePrice))}${row('Your parts and warranty', '+' + kes(each - C.product.basePrice))}${row('Quantity', l.qty)}${row('Laptops total', kes(each * l.qty))}</dl></div>`;
    }).join('');
  }
  function promoBox(t) {
    const applied = st().promoCode, live = t.promo, note = applied ? { ok: live.ok, message: live.ok ? live.message : 'Not applied. ' + live.message } : promoNote;
    return `<div class="promo">${applied
      ? `<div class="promo-on"><span>Promo code <strong>${esc(applied)}</strong></span><button type="button" class="link" id="promo-remove" data-act="promo-remove">Remove</button></div>`
      : `<form data-form="promo" novalidate><label for="promo">Promo code</label><div class="promo-in"><input id="promo" name="promo" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="24" value="${esc(promoNote?.typed || '')}" ${promoNote ? 'aria-describedby="promo-note" aria-invalid="true"' : ''}><button class="btn quiet" id="promo-apply">Apply</button></div></form>`}
      ${note ? `<p id="promo-note" class="${note.ok ? 'good' : 'err'}">${icon(note.ok ? 'check' : 'alert')}<span>${esc(note.message)}</span></p>` : ''}</div>`;
  }
  function summary() {
    const t = totals(), gap = C.freeDeliveryOver - (t.subtotal - t.discount);
    return `<aside class="summary" aria-labelledby="sum-h"><h2 id="sum-h">Order summary</h2>${lineRows(st().cart)}${promoBox(t)}<dl class="rows money">${priceRows(t)}</dl>
      ${st().form.method === 'standard' && !t.freeBecause && gap >= 0 ? `<p class="hint">Standard delivery is free on orders over ${kes(C.freeDeliveryOver)}</p>` : ''}</aside>`;
  }
  const layout = (title, body) => `<div class="page"><div class="col"><h1 tabindex="-1">${title}</h1>${flashBox()}${body}</div>${summary()}</div>`;

  /* ---------- Build page ---------- */
  function options() {
    const c = st().config, brand = brandOf(c.cpu);
    const brands = `<div class="brands" role="radiogroup" aria-label="Processor brand">${Object.keys(C.brands).map(b => `<label class="choice"><input type="radio" id="brand-${b}" name="brand" value="${b}" aria-label="${C.brands[b].name}" ${b === brand ? 'checked' : ''}>${logo(b)}</label>`).join('')}</div>`;
    const group = (g, wide) => {
      const o = C.options[g];
      return `<fieldset class="group"><legend><span>${o.label}</span></legend>${g === 'cpu' ? brands : ''}<div class="choices ${wide ? 'stack' : 'tiles'}">${o.choices.filter(x => !x.brand || x.brand === brand).map(x => {
        const why = R.blocked(g, x.id, c), left = g === 'cpu' ? R.stockLeft(x.id, st().sold) : null, off = why || left === 0;
        return `<label class="choice${off ? ' off' : ''}"><input type="radio" id="${g}-${x.id}" name="${g}" value="${x.id}" ${c[g] === x.id ? 'checked' : ''} ${off ? 'disabled' : ''}>
          <span class="c-main"><span class="c-name">${x.name}</span>${x.note ? `<span class="soft">${x.note}</span>` : ''}${why ? `<span class="soft">${why}</span>` : ''}</span>
          <span class="c-price">${x.price ? '+' + kes(x.price) : 'Included'}${left !== null ? `<span class="soft">${left ? left + ' in stock' : 'Sold out'}</span>` : ''}</span></label>`;
      }).join('')}</div></fieldset>`;
    };
    const room = Math.max(0, R.roomFor(c.cpu, st().cart, st().sold)), left = R.stockLeft(c.cpu, st().sold), inCart = left - room;
    const qty = Math.min(st().qty, Math.max(1, room)), unit = R.unitPrice(c), cpu = R.choice('cpu', c.cpu).name;
    return `<form data-form="add" novalidate>
      ${group('cpu', true)}${configNote ? `<p class="hint note" role="status">${icon('check')}<span>${configNote}</span></p>` : ''}${group('ram')}${group('ssd')}
      <fieldset class="group"><legend><span>Extended warranty</span></legend><p class="hint">Priced on your configuration, so it changes as you change parts</p><div class="choices stack">${C.warranties.map(w => `<label class="choice"><input type="radio" id="warranty-${w.id}" name="warranty" value="${w.id}" ${c.warranty === w.id ? 'checked' : ''}><span class="c-main"><span class="c-name">${w.name}</span><span class="soft">${w.note}${w.rate ? `, ${w.rate * 100}% of the configured price` : ''}</span></span><span class="c-price">${w.rate ? '+' + kes(R.warrantyPrice(c, w.id)) : 'Included'}</span></label>`).join('')}</div></fieldset>
      <div class="group"><h2 class="h-small">Your price</h2><dl class="rows">${row('Base price', kes(C.product.basePrice))}${R.extras(c).map(r => row(r.label, r.amount ? '+' + kes(r.amount) : 'Included')).join('')}${row('Price each', kes(unit), 'each')}</dl></div>
      <div class="buy"><div class="buy-price"><span class="soft">${qty > 1 ? `${qty} laptops` : 'Total'}, VAT included</span><strong>${kes(unit * qty)}</strong></div>
        ${stepper('build', qty, room, 'How many laptops')}
        <button class="btn main" id="add" ${room ? '' : 'disabled'}>Add to cart</button>
        <p class="hint buy-note">${room === 0 ? (left ? `All ${left} ${cpu} laptops in stock are already in your cart` : `${cpu} is sold out`) : qty >= room ? `That's every ${cpu} laptop we have left${inCart ? `, counting the ${inCart} in your cart` : ''}` : ''}</p></div></form>`;
  }
  function build() {
    // Every label is drawn once and kept, so a change crossfades and can be interrupted at any moment.
    const prints = (g, draw) => C.options[g].choices.map(x => `<span class="print" data-for="${g}-${x.id}">${draw(x)}</span>`).join('');
    // Each stick is printed with its own size, never the total, so two sticks can't be read as double the memory.
    const stick = (n, which) => `<div class="stick ${n}"><img src="img/part-ram.webp" width="1100" height="476" alt=""><div class="sticker">${prints('ram', x => `<b>${x.id / x.sticks} GB</b><i>Stick ${x.sticks === 1 ? 1 : which} of ${x.sticks}<br>DDR5-5600</i>`)}</div></div>`;
    return `<div class="build"><section class="stage" aria-label="Product">
        <div class="stage-text"><h1 tabindex="-1">Framework Laptop 13</h1><p>A 13.5-inch laptop that opens up, so you choose the parts now and can change them later</p><p class="from">Base price ${kes(C.product.basePrice)}</p></div>
        <div class="shots" id="shots"><div class="cam"><img class="s-out" src="img/outside.webp" width="1440" height="1224" fetchpriority="high" alt="Framework Laptop 13 open, seen from the front, with a silver body and black keyboard">
          <div class="s-in"><img class="s-base" src="img/inside.webp" width="1320" height="1122" alt="Framework Laptop 13 with its keyboard cover off, showing the fan, heat pipe, storage drive and battery"><img class="s-blur" src="img/inside-blur.webp" width="660" height="561" alt="">
            ${Object.keys(PARTS).map(k => `<button type="button" class="pin p-${k}" data-act="focus" data-part="${k}" aria-label="Look at the ${PARTS[k].toLowerCase()}">${PARTS[k]}</button>`).join('')}</div></div>
          <div class="close c-cpu" data-close="cpu" aria-hidden="true"><img src="img/part-chip.webp" width="720" height="720" alt="">${logo('amd', 'print')}${logo('intel', 'print')}${prints('cpu', x => x.name)}</div>
          <div class="close c-ram" data-close="ram" aria-hidden="true">${stick('back', 1)}${stick('front', 2)}</div>
          <div class="close c-ssd" data-close="ssd" aria-hidden="true"><img src="img/part-ssd.webp" width="1200" height="336" alt=""><div class="sticker">${prints('ssd', x => `<b>${x.name}</b><i>NVMe SSD<br>M.2 2280</i>`)}</div></div>
          ${VIEWS.filter(v => v[3]).map(([id, , file, alt]) => `<img class="angle" data-angle="${id}" src="img/${file}.webp" width="1200" height="800" alt="${alt}">`).join('')}
          <p class="cap" id="cap"></p><button type="button" class="unzoom" data-act="unzoom" aria-label="Close the close-up" hidden>${icon('close')}</button></div>
        <div class="views" role="group" aria-label="Pictures of the laptop">${VIEWS.map(([id, name, file]) => `<button type="button" data-act="view" data-view="${id}"><img src="img/${file}.webp" width="1200" height="800" alt=""><span>${name}</span></button>`).join('')}</div>
      </section><section class="panel" aria-label="Choose your parts"><h2>Choose your parts</h2><div id="options">${options()}</div></section></div>
      <section class="about"><div><h2>In every laptop</h2><dl class="rows spec">${row('Display', '13.5-inch, 2880 by 1920, matte')}${row('Battery', '61 Wh, replaceable')}${row('Memory', 'DDR5, two slots you can upgrade later')}${row('Ports', 'Four swappable cards, such as USB-C, USB-A and HDMI')}${row('Weight', 'About 1.3 kg')}${row('In the box', 'Laptop, charger, screwdriver')}</dl></div>
        <div><h2>How our prices work</h2><ul class="plain"><li>Every price is in Kenya Shillings and already includes VAT at 16%, on laptops and on delivery</li><li>Longer warranties cost 6% or 10% of the configured price, because dearer parts cost more to replace</li><li>Delivery depends on your county and starts at ${kes(C.delivery.standard.fees[1])}. Pickup is free</li><li>Standard delivery is free on orders over ${kes(C.freeDeliveryOver)}, after any discount</li></ul></div>
        <div class="photos"><h2>A closer look</h2><div><figure><img src="img/opened.webp" width="1200" height="796" loading="lazy" alt="Framework Laptop 13 with its screen up and keyboard off, next to its box, two memory sticks and a storage drive"><figcaption>Lift the keyboard off to reach every part</figcaption></figure><figure><img src="img/cards.webp" width="1280" height="855" loading="lazy" alt="Underside of a Framework Laptop with two empty port slots and four port cards laid out beside it"><figcaption>Ports are cards you slide in and swap</figcaption></figure></div></div></section>`;
  }
  function stage() {
    const s = $('#shots'); if (!s) return;
    const c = st().config, on = view === 'inside' ? part : '';
    s.dataset.view = view; s.dataset.part = on;
    s.querySelectorAll('.close').forEach(e => e.classList.toggle('on', e.dataset.close === on));
    s.querySelectorAll('.print[data-for]').forEach(e => { const [g, id] = e.dataset.for.split('-'); e.classList.toggle('on', c[g] === id); });
    Object.keys(C.brands).forEach(b => $('.close .l-' + b, s).classList.toggle('on', b === brandOf(c.cpu)));
    const mem = R.choice('ram', c.ram);
    $('.c-ram', s).classList.toggle('single', mem.sticks === 1);
    s.querySelectorAll('.pin').forEach(e => { e.disabled = view !== 'inside' || !!on; });
    $('#cap').textContent = on ? `${PARTS[on]}, ${R.choice(on, c[on]).name}${on === 'ram' ? ` in total (${mem.note})` : ''}` : view === 'inside' ? 'Choose a part to see it up close' : '';
    $('.s-in', s).setAttribute('aria-hidden', view !== 'inside'); $('.s-out', s).setAttribute('aria-hidden', view !== 'outside');
    s.querySelectorAll('.angle').forEach(e => { const here = e.dataset.angle === view; e.classList.toggle('on', here); e.setAttribute('aria-hidden', !here); });
    $('.unzoom', s).hidden = !on; $('.stage').classList.toggle('zoomed', !!on);
    document.querySelectorAll('.views button').forEach(b => b.setAttribute('aria-pressed', b.dataset.view === view));
  }

  /* ---------- Checkout stages ---------- */
  function overStock() { return [...new Set(st().cart.map(l => l.config.cpu))].filter(cpu => R.roomFor(cpu, st().cart, st().sold) < 0); }
  function cart() {
    if (!st().cart.length) return `<div class="empty"><h1 tabindex="-1">Your cart is empty</h1><p>Choose your parts and the laptop you build will show up here</p>${flashBox()}<a class="btn main" href="#/">Choose your parts</a></div>`;
    const over = overStock();
    return layout('Your cart', `${over.map(cpu => `<div class="notice bad" role="alert">${icon('alert')}<p>Only ${R.stockLeft(cpu, st().sold)} ${R.choice('cpu', cpu).name} laptops are left. Lower the quantity to continue.</p></div>`).join('')}
      <ul class="lines">${st().cart.map(l => {
        const k = R.configKey(l.config), max = R.roomFor(l.config.cpu, st().cart, st().sold, k);
        return `<li><div class="thumb"><img src="img/outside.webp" width="1440" height="1224" alt=""></div><div class="l-main"><h2>Framework Laptop 13</h2><p class="soft">${esc(configText(l.config))}</p><p class="soft">${kes(R.unitPrice(l.config))} each</p></div>
          <strong class="l-price">${kes(R.unitPrice(l.config) * l.qty)}</strong>
          <div class="l-act">${stepper(k, l.qty, max, 'Quantity')}<button type="button" class="link" data-act="remove" data-id="${k}" aria-label="Remove ${esc(configText(l.config))}">${icon('trash')}Remove</button>${l.qty >= max ? `<span class="hint">No more ${R.choice('cpu', l.config.cpu).name} in stock</span>` : ''}</div></li>`;
      }).join('')}</ul>
      <div class="actions"><a class="btn quiet" href="#/">${icon('back')}Add another laptop</a><button type="button" class="btn main" data-act="to-delivery" ${over.length ? 'disabled' : ''}>Continue to delivery</button></div>`);
  }

  const shownPhone = raw => R.phoneLocal(raw) || raw;
  const field = (k, label, attrs, help = '', tel = false) => `<div class="field f-${k}"><label for="${k}">${label} <span class="req" aria-hidden="true">*</span></label>${tel ? '<div class="tel"><span id="' + k + '-code">+254</span>' : ''}<input id="${k}" name="${k}" value="${esc(tel ? shownPhone(st().form[k]) : st().form[k])}" required ${attrs} aria-describedby="${tel ? k + '-code ' : ''}${help ? k + '-help ' : ''}${k}-err" ${errors[k] ? 'aria-invalid="true"' : ''}>${tel ? '</div>' : ''}${help ? `<p class="hint" id="${k}-help">${help}</p>` : ''}${err(k)}</div>`;
  function delivery() {
    const f = st().form, zone = R.zoneOf(f.county), t = totals();
    const method = id => {
      const m = C.delivery[id], q = R.deliveryQuote(id, f.county, f.pickupPoint);
      const free = id !== 'pickup' && !!R.price({ cart: st().cart, promoCode: st().promoCode, method: id, county: f.county }).freeBecause;
      const when = q.unavailable ? q.unavailable : !q.known ? 'Choose your county to see the date' : id === 'pickup' ? `Ready from ${q.date}` : `Arrives by ${q.date}`;
      const cost = id === 'pickup' ? 'Free' : !zone ? `From ${kes(m.fees[1])}` : q.unavailable ? 'Unavailable' : free ? 'Free' : kes(q.fee);
      return `<label class="choice${q.unavailable ? ' off' : ''}"><input type="radio" id="method-${id}" name="method" value="${id}" ${f.method === id ? 'checked' : ''} ${q.unavailable ? 'disabled' : ''}>${icon(id)}<span class="c-main"><span class="c-name">${m.name}</span><span class="soft">${when}</span></span><span class="c-price">${cost}</span></label>`;
    };
    return layout('Delivery details', `${errorBox()}<p class="hint">Fields marked <span class="req">*</span> are required</p><form data-form="delivery" novalidate>
      <fieldset class="group fields"><legend>About you</legend>${field('name', 'Full name', 'autocomplete="name" maxlength="80"')}${field('email', 'Email address', 'type="email" autocomplete="email" maxlength="120"')}${field('phone', 'Mobile number', 'type="tel" autocomplete="tel" inputmode="tel" maxlength="32"', '', true)}</fieldset>
      <fieldset class="group fields"><legend>Where you are</legend><div class="field"><label for="county">County <span class="req" aria-hidden="true">*</span></label><select id="county" name="county" required aria-describedby="county-err" ${errors.county ? 'aria-invalid="true"' : ''}><option value="">Choose a county</option>${Object.keys(C.counties).map(c => `<option ${f.county === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>${err('county')}</div>
        ${field('town', 'Town', 'autocomplete="address-level2" list="towns" maxlength="60"')}<datalist id="towns">${zone ? C.counties[f.county].slice(1).map(x => `<option value="${esc(x)}">`).join('') : ''}</datalist></fieldset>
      <fieldset class="group"><legend>How you get it <span class="req" aria-hidden="true">*</span></legend><div class="choices stack">${['standard', 'express', 'pickup'].map(method).join('')}</div>${err('method')}</fieldset>
      ${f.method === 'pickup' ? `<fieldset class="group"><legend>Pickup point <span class="req" aria-hidden="true">*</span></legend><div class="choices stack">${C.pickupPoints.map(p => `<label class="choice"><input type="radio" id="pickupPoint-${p.id}" name="pickupPoint" value="${p.id}" ${f.pickupPoint === p.id ? 'checked' : ''}><span class="c-main"><span class="c-name">${p.name}</span><span class="soft">${p.hours}</span></span></label>`).join('')}</div>${err('pickupPoint')}<p class="hint">Bring your ID and order number. We keep your laptop for seven days.</p></fieldset>`
        : `<div class="group">${field('address', 'Delivery address', 'autocomplete="street-address" maxlength="160"', 'Street, building, and house or office number')}</div>`}
      <div class="actions"><a class="btn quiet" href="#/cart">${icon('back')}Back to cart</a><button class="btn main" id="next">Continue to payment</button></div></form>`);
  }

  function payment() {
    const p = st().payment, t = totals(), pickup = st().form.method === 'pickup';
    if (p.onArrival === 'mpesa' && R.arrivalMpesaBlocked(t.total)) { p.onArrival = 'cash'; S.save(); }
    const names = { mpesa: ['M-Pesa', 'Approve a request on your phone'], card: ['Debit or credit card', 'Practice cards only'], cash: pickup ? ['Pay when you pick up', 'At the counter'] : ['Pay on delivery', 'When the rider arrives'] };
    const extra = {
      mpesa: () => `<div class="field"><label for="mpesaPhone">M-Pesa number <span class="req" aria-hidden="true">*</span></label><div class="tel"><span id="mpesaPhone-code">+254</span><input id="mpesaPhone" name="mpesaPhone" type="tel" inputmode="tel" autocomplete="tel" maxlength="32" required value="${esc(shownPhone(p.phone))}" aria-describedby="mpesaPhone-code mpesaPhone-help mpesaPhone-err" ${errors.mpesaPhone ? 'aria-invalid="true"' : ''}></div><p class="hint" id="mpesaPhone-help">We send the payment request here. We never ask for your PIN.</p>${err('mpesaPhone')}</div>${server ? `<fieldset class="inner"><legend>How to test M-Pesa</legend><div class="choices stack">${[['real', 'Send a real prompt to this phone', `Takes ${kes(server.amount)} from your M-Pesa, not the full price${server.test ? ". Uses Safaricom's test system" : ''}`], ['sim', 'Use a simulated phone', 'No money moves, and you choose if it passes or fails']].map(([id, n, d]) => `<label class="choice"><input type="radio" id="mpesaMode-${id}" name="mpesaMode" value="${id}" ${p.mpesaMode === id ? 'checked' : ''}><span class="c-main"><span class="c-name">${n}</span><span class="soft">${d}</span></span></label>`).join('')}</div></fieldset>` : ''}`,
      card: () => `<fieldset class="inner"><legend>Choose a test card <span class="req" aria-hidden="true">*</span></legend><p class="hint">This shop is a simulation, so it never asks for a real card number</p><div class="choices stack">${C.testCards.map(c => `<label class="choice"><input type="radio" id="card-${c.id}" name="card" value="${c.id}" ${p.card === c.id ? 'checked' : ''}><span class="c-main"><span class="c-name">${c.name}</span><span class="soft">${c.note}</span></span></label>`).join('')}</div>${err('card')}</fieldset>`,
      cash: () => `<fieldset class="inner"><legend>How will you pay ${pickup ? 'at the counter' : 'the rider'}?</legend><div class="choices tiles two">${[['cash', 'Cash', ''], ['mpesa', 'M-Pesa', R.arrivalMpesaBlocked(t.total)]].map(([id, n, why]) => `<label class="choice${why ? ' off' : ''}"><input type="radio" id="onArrival-${id}" name="onArrival" value="${id}" ${p.onArrival === id && !why ? 'checked' : ''} ${why ? 'disabled' : ''}><span class="c-main"><span class="c-name">${n}</span>${why ? `<span class="soft">${why}</span>` : ''}</span></label>`).join('')}</div><p class="hint">Have ${kes(t.total)} ready. You can check the laptop before you pay.</p></fieldset>`
    };
    return layout('Payment', `${errorBox()}<form data-form="payment" novalidate><fieldset class="group"><legend>How you want to pay <span class="req" aria-hidden="true">*</span></legend><div class="choices stack">${Object.keys(names).map(id => {
      const why = R.paymentBlocked(id, t.total, st().form.method), on = p.type === id && !why;
      return `<div class="paywrap${on ? ' open' : ''}"><label class="choice${why ? ' off' : ''}"><input type="radio" id="type-${id}" name="type" value="${id}" ${on ? 'checked' : ''} ${why ? 'disabled' : ''}>${icon(id)}<span class="c-main"><span class="c-name">${names[id][0]}</span><span class="soft">${why || names[id][1]}</span></span></label>${on ? `<div class="payextra">${extra[id]()}</div>` : ''}</div>`;
    }).join('')}</div>${err('type')}</fieldset>
      <div class="actions"><a class="btn quiet" href="#/delivery">${icon('back')}Back to delivery</a><button class="btn main" id="next">Review your order</button></div></form>`);
  }

  function payText(p, pickup) {
    if (p.type === 'mpesa') return `M-Pesa, ${R.phoneText(p.phone)}${realPay() ? `, real prompt for ${kes(server.amount)}` : ''}`;
    if (p.type === 'card') return C.testCards.find(c => c.id === p.card).name;
    return `${pickup ? 'On pickup' : 'On delivery'}, ${p.onArrival === 'mpesa' ? 'by M-Pesa' : 'in cash'}`;
  }
  function deliveryRows(f, quote) {
    if (f.method === 'pickup') { const p = C.pickupPoints.find(x => x.id === f.pickupPoint); return [['Method', 'Pick up yourself'], ['Pickup point', p.name], ['Opening hours', p.hours], ['Ready from', quote.date]]; }
    return [['Method', C.delivery[f.method].name], ['Address', `${f.address}, ${f.town}, ${f.county} County`], ['Arrives by', quote.date]];
  }
  const customerRows = f => [['Name', f.name], ['Email', f.email], ['Mobile', R.phoneText(f.phone)], ['Town and county', `${f.town}, ${f.county}`]];
  const block = (title, rows, edit) => `<section class="block"><div class="block-h"><h2>${title}</h2>${edit ? `<a href="#/${edit}" aria-label="Change ${title.toLowerCase()}">Change</a>` : ''}</div><dl class="rows left">${rows.map(([a, b]) => row(esc(a), esc(b))).join('')}</dl></section>`;
  function review() {
    const f = st().form, p = st().payment, t = totals(), online = p.type !== 'cash';
    return layout('Review your order', `<p class="lead">Check everything, then ${online ? 'pay' : 'place your order'}. ${realPay() ? `Your phone will be asked for ${kes(server.amount)} as a test, not the full price.` : 'Nothing has been charged yet.'}</p>
      ${block('Laptops', st().cart.map(l => [`${l.qty} × Framework Laptop 13`, configText(l.config)]), 'cart')}${block('Your details', customerRows(f), 'delivery')}${block('Delivery', deliveryRows(f, t.quote), 'delivery')}${block('Payment', [['Method', payText(p, f.method === 'pickup')]], 'payment')}
      <div class="actions"><a class="btn quiet" href="#/payment">${icon('back')}Back to payment</a><button type="button" class="btn main" id="place" data-act="place">${realPay() ? 'Send M-Pesa prompt' : online ? `Pay ${kes(t.total)}` : `Place order, ${kes(t.total)}`}</button></div>`);
  }

  /* ---------- Leaving the order page on a shared computer ---------- */
  const STAY = 50000, AFTER_PRINT = 30000;   // milliseconds
  const orderHere = () => { const { name, id } = route(); return name === 'order' ? st().orders.find(o => o.ref === id) : null; };
  const secondsLeft = o => Math.max(0, Math.ceil((o.until - Date.now()) / 1000));
  const leaveText = o => { const n = secondsLeft(o); return `${n} second${n === 1 ? '' : 's'}`; };
  function leave() {
    const o = orderHere(); if (!o) return;
    S.endVisit(o.ref); $('#guide').close(); view = 'outside'; part = '';
    location.replace('#/');                                     // replaces the order in the Back button's history
    toast('Order finished. Your details were removed from this browser');
  }
  // The end time is saved with the order, so a refresh or a closed tab doesn't restart or skip the clock.
  function watchOrder() {
    const o = orderHere(), now = Date.now();
    if (o && o.until <= now) return leave();
    if (o && $('#leave-in')) { $('#leave-in').textContent = leaveText(o); if (secondsLeft(o) === 15) say('This page closes in 15 seconds. Choose I need more time to stay'); }
    if (st().orders.some(x => x.until <= now)) { const s = st(); s.orders = s.orders.filter(x => !(x.until <= now)); S.save(); }
  }

  function confirmation(id) {
    const o = st().orders.find(x => x.ref === id);
    if (o && !o.until) { o.until = Date.now() + STAY; S.save(); }
    if (!o) return `<div class="empty"><h1 tabindex="-1">We can't find that order</h1><p>For privacy, an order is removed from this browser shortly after it is placed, and it can't be opened anywhere else</p><a class="btn main" href="#/">Build a laptop</a></div>`;
    return `<article class="receipt"><header><h1 tabindex="-1">Order confirmed</h1><p class="lead">Thank you, ${esc(o.customer[0][1].split(/\s+/)[0])}. ${esc(o.next)}</p>
        <div class="leave noprint"><p>To protect your details on a shared computer, this page closes in <strong id="leave-in">${leaveText(o)}</strong>. Print or download your order first if you need a copy.</p><span class="pair"><button type="button" class="btn quiet" data-act="more-time">I need more time</button><button type="button" class="btn quiet" data-act="leave">Finish now</button></span></div>
        <dl class="refs">${row('Order number', `<strong>${esc(o.ref)}</strong>`)}${row('Status', `<strong>${esc(o.status)}</strong>`)}${row('Placed', esc(o.placed))}</dl></header>
      <div class="r-grid">${block('Your details', o.customer)}${block('Delivery', o.delivery)}</div>${block('Payment', o.payment)}
      <section class="block"><div class="block-h"><h2>Laptops</h2></div>${o.lines.map(l => `<div class="sumline"><p class="sumname">${esc(l.qty)} × Framework Laptop 13 <span class="soft">${esc(l.text)}</span></p><dl class="rows">${row('Base price', kes(l.base))}${row('Parts and warranty', '+' + kes(l.extra))}${row('Laptops total', kes((l.base + l.extra) * l.qty))}</dl></div>`).join('')}
        <dl class="rows money">${row('Subtotal', kes(o.t.subtotal))}${row('Discount' + (o.t.code ? ` <span class="soft">${esc(o.t.code)}</span>` : ''), (o.t.discount ? '-' : '') + kes(o.t.discount))}${row('Delivery', kes(o.t.delivery))}${row(o.due ? 'Total to pay' : 'Total paid', kes(o.t.total), 'total')}${row('VAT at 16%, already in the total', kes(o.t.vat), 'soft')}</dl></section>
      <div class="actions noprint"><a class="btn quiet" href="#/">Build another laptop</a><span class="pair"><button type="button" class="btn quiet" data-act="print">${icon('print')}Print</button><button type="button" class="btn main" data-act="download" data-id="${esc(o.ref)}">${icon('download')}Download PDF</button></span></div></article>`;
  }

  /* ---------- Drawing ---------- */
  let lastRoute = null;
  function draw() {
    let { name, id } = route();
    const s = st(), problem = () => {
      if (['delivery', 'payment', 'review'].includes(name)) {
        if (!s.cart.length) return ['cart', ''];
        if (overStock().length) return ['cart', ''];
      }
      if (['payment', 'review'].includes(name) && (!s.deliveryDone || Object.keys(R.validateDelivery(s.form)).length)) return ['delivery', 'Fill in your delivery details first'];
      if (name === 'review') {
        const e = R.validatePayment(s.payment, totals().total, s.form.method);
        if (!s.paymentDone || Object.keys(e).length) return ['payment', s.paymentDone && e.type ? e.type : 'Choose how you want to pay first'];
      }
    };
    const p = problem();
    if (p) { flash = p[1]; history.replaceState(null, '', '#/' + p[0]); name = p[0]; }
    const key = name + '/' + (id || ''), moved = key !== lastRoute;
    if (moved) { errors = {}; promoNote = null; configNote = ''; }
    const views = { build, cart, delivery, payment, review, order: () => confirmation(id) };
    const known = Object.hasOwn(views, name) ? name : 'build';
    const active = document.activeElement?.id;
    header();
    $('#main').innerHTML = views[known]();
    document.body.dataset.route = known;
    if (known === 'build') stage();
    document.title = { build: 'Unda, the laptop you build before you buy', cart: 'Your cart', delivery: 'Delivery details', payment: 'Payment', review: 'Review your order', order: 'Order confirmed' }[known] + (known === 'build' ? '' : ', Unda');
    if (moved) { if (lastRoute !== null) { scrollTo(0, 0); $('#main h1')?.focus({ preventScroll: true }); } lastRoute = key; }
    else if (active) document.getElementById(active)?.focus({ preventScroll: true });
  }
  function redrawOptions() {
    const active = document.activeElement?.id;
    $('#options').innerHTML = options(); stage(); header();
    if (active) document.getElementById(active)?.focus({ preventScroll: true });
  }
  const sayTotal = () => say(`Total ${kes(totals().total)}`);

  function showErrors(e) {
    errors = e; draw();
    const k = Object.keys(e)[0]; if (!k) return;
    const el = document.getElementById(k) || $(`input[name="${k}"]:checked:not(:disabled)`) || $(`input[name="${k}"]:not(:disabled)`);
    el?.focus();
  }
  // Updates one field's message without redrawing, so a click on another control is never lost.
  function patchError(k, message) {
    if (message) errors[k] = message; else delete errors[k];
    const p = document.getElementById(k + '-err'), i = document.getElementById(k); if (!p || !i) return;
    p.hidden = !message; $('span', p).textContent = message || '';
    if (message) i.setAttribute('aria-invalid', 'true'); else i.removeAttribute('aria-invalid');
  }

  /* ---------- Placing the order ---------- */
  function newRef() {
    const abc = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; let ref;
    do ref = 'UND-' + R.kenyaNow().iso.slice(2).replace(/-/g, '') + '-' + [...crypto.getRandomValues(new Uint8Array(5))].map(b => abc[b % 32]).join(''); while (st().orders.some(o => o.ref === ref));
    return ref;
  }
  function draftOrder() {
    const s = st(), f = s.form, p = s.payment, t = totals(), due = p.type === 'cash', pickup = f.method === 'pickup';
    return {
      ref: newRef(), due, status: due ? `Confirmed, payment due on ${pickup ? 'pickup' : 'delivery'}` : 'Paid, being built',
      next: pickup ? `Your order will be ready from ${t.quote.date}.` : `Your order should arrive by ${t.quote.date}.`,
      customer: customerRows(f), delivery: deliveryRows(f, t.quote), payment: [['Method', payText(p, pickup)], [due ? 'Amount due' : 'Amount paid', kes(t.total)], ...(realPay() ? [['Really taken by M-Pesa', `${kes(server.amount)}, as a test`]] : [])], real: realPay(),
      lines: s.cart.map(l => ({ qty: l.qty, cpu: l.config.cpu, text: configText(l.config), base: C.product.basePrice, extra: R.unitPrice(l.config) - C.product.basePrice })),
      t: { subtotal: t.subtotal, discount: t.discount, code: t.promo?.ok ? t.promo.code : '', delivery: t.delivery, vat: t.vat, total: t.total }
    };
  }
  /* A real payment is written down before the prompt is sent and removed once it is settled, so money
     taken after a refresh or after "Stop waiting" still ends up as an order. */
  function dropPending(ref) { const s = st(); s.pending = s.pending.filter(p => p.order.ref !== ref); S.save(); }
  const sameItems = (order, cart) => JSON.stringify(order.lines.map(l => [l.qty, l.text])) === JSON.stringify(cart.map(l => [l.qty, configText(l.config)]));

  /* Saves the order. Returns the processor that ran out, or '' when it was saved. */
  function record(order, late) {
    S.reload();                                                 // another tab may have bought stock meanwhile
    dropPending(order.ref);
    if (st().orders.some(o => o.ref === order.ref)) return '';  // another tab saved it first
    const need = {}; order.lines.forEach(l => { need[l.cpu] = (need[l.cpu] || 0) + l.qty; });
    const short = Object.keys(need).find(cpu => need[cpu] > R.stockLeft(cpu, st().sold));
    if (short && !order.real) return short;
    if (short) { order.status = 'Paid, waiting for stock'; order.next = `${R.choice('cpu', short).name} sold out while you were paying. Your payment and order are saved.`; }
    order.at = Date.now();
    order.placed = new Date().toLocaleString('en-GB', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Africa/Nairobi' });
    const s = st();
    Object.keys(need).forEach(cpu => { s.sold[cpu] = (s.sold[cpu] || 0) + need[cpu]; });
    s.orders.push(order);
    if (late && !sameItems(order, s.cart)) { S.save(); return ''; }   // they have moved on to another order
    s.cart = []; s.promoCode = ''; s.deliveryDone = s.paymentDone = false; s.qty = 1;
    s.form = S.blankForm();                                     // the next person on this computer should not see it
    if (!R.stockLeft(s.config.cpu, s.sold)) s.config = R.settle({ ...s.config, cpu: C.options.cpu.choices.find(c => R.stockLeft(c.id, s.sold))?.id || s.config.cpu }).config;
    s.payment = { type: '', phone: '', card: '', onArrival: 'cash', mpesaMode: s.payment.mpesaMode };
    S.save(); return '';
  }
  function finish(order) {
    const short = record(order);
    if (short) flash = `Sorry, ${R.choice('cpu', short).name} stock ran out before your order went through. You have not been charged.`;
    closePay(); go(short ? 'cart' : 'order/' + order.ref);
  }

  /* Asks about payments that were left unanswered, on opening the site and for a while after someone stops waiting. */
  let lateTimer;
  function checkLater(ms) { clearTimeout(lateTimer); if (server && st().pending.length) lateTimer = setTimeout(settlePending, ms); }
  async function settlePending() {
    if (busy) return checkLater(15000);
    for (const p of [...st().pending]) {
      const age = Date.now() - p.at; let r = { state: 'pending' };
      try { r = await ask('/status?ref=' + encodeURIComponent(p.order.ref)); } catch (e) { if (e.status === 404 && age > 120000) r = { state: 'failed' }; }
      if (busy) return checkLater(15000);
      if (r.state === 'paid') { record(p.order, true); if (!st().cart.length) go('order/' + p.order.ref); toast(`M-Pesa confirmed your payment for order ${p.order.ref}`); }
      else if (r.state === 'failed' || age > 864e5) dropPending(p.order.ref);
    }
    if (st().pending.some(p => Date.now() - p.at < 600000)) checkLater(15000);
  }

  /* ---------- Simulated payment ---------- */
  let timer, order, attempt = 0;
  function closePay() { attempt++; clearInterval(timer); clearTimeout(timer); busy = false; checkLater(5000); const d = $('#pay'); if (d.open) d.close(); }
  function payView(html, focus) { const d = $('#pay'); d.innerHTML = html; if (!d.open) d.showModal(); $(focus || 'h2', d)?.focus(); }
  function place() {
    if (busy) return; busy = true;
    order = draftOrder();
    if (st().payment.type === 'cash') return finish(order);
    startPay();
  }
  function startPay() {
    const p = st().payment, amount = kes(order.t.total);
    clearInterval(timer); clearTimeout(timer);
    if (p.type === 'card') {
      payView(`<h2 id="pay-title" tabindex="-1">Checking with your bank</h2><p>${amount} on ${C.testCards.find(c => c.id === p.card).name.toLowerCase()}</p><div class="bar"><span></span></div>`);
      timer = setTimeout(() => { const r = C.testCards.find(c => c.id === p.card).result; r === 'success' ? finish(order) : failPay(r); }, 1800);
      return;
    }
    if (order.real) { startRealPay(); return; }
    let left = 60;
    payView(`<h2 id="pay-title" tabindex="-1">Check your phone</h2><p>We sent an M-Pesa request to ${R.phoneText(p.phone)}. It ends in <span id="secs">60</span> seconds.</p>
      <div class="phone"><p class="phone-h">Simulated phone</p><p>Pay <strong>${amount}</strong> to Unda, order ${order.ref}?</p><button type="button" class="btn main" data-act="mpesa" data-r="ok">Approve payment</button><button type="button" class="btn quiet" data-act="mpesa" data-r="decline">Decline</button><button type="button" class="btn quiet" data-act="mpesa" data-r="funds">Pretend the balance is too low</button></div>
      <p class="hint">On a real phone you would enter your PIN here. This page never asks for it.</p>`);
    timer = setInterval(() => { left--; const e = $('#secs'); if (e) e.textContent = left; if (left <= 0) failPay('The request timed out because nobody answered it. Nothing was charged.'); }, 1000);
  }

  /* The real thing: our server asks M-Pesa to prompt the phone, then we keep asking whether it was paid. */
  async function ask(path, body) {
    const r = await fetch(Unda.mpesaServer.replace(/\/$/, '') + path, body && { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    const data = await r.json(); if (!r.ok) throw Object.assign(new Error(data.error), { known: true, status: r.status }); return data;
  }
  async function startRealPay() {
    const mine = ++attempt, phone = R.phone(st().payment.phone);
    payView(`<h2 id="pay-title" tabindex="-1">Sending the request</h2><p>Keep your phone unlocked and nearby.</p><div class="waiting" hidden></div>`);
    const first = !st().pending.some(p => p.order.ref === order.ref);
    if (first) { st().pending.push({ order, at: Date.now() }); S.save(); }
    try { await ask('/pay', { phone, ref: order.ref }); if (mine === attempt) waitForPhone(mine, phone); }
    catch (e) { if (first && [400, 403, 429].includes(e.status)) dropPending(order.ref); if (mine === attempt) failPay(e.known ? esc(e.message) : "We couldn't reach the payment server. If a prompt still appears on your phone, decline it."); }
  }
  function waitForPhone(mine, phone) {
    let tries = 0;
    payView(`<h2 id="pay-title" tabindex="-1">Check your phone</h2><p>We sent an M-Pesa request for <strong>${kes(server.amount)}</strong> to ${R.phoneText(phone)}. Enter your PIN on your phone to approve it. This page updates by itself.</p><p class="hint waiting">Waiting for M-Pesa</p><div class="stackbtn"><button type="button" class="btn quiet" data-act="stop-waiting">Stop waiting</button></div>`);
    const check = async () => {
      let r = { state: 'pending' }; try { r = await ask('/status?ref=' + encodeURIComponent(order.ref)); } catch { /* a missed check is fine, try again */ }
      if (mine !== attempt) return;
      if (r.state === 'paid') return finish(order);
      if (r.state === 'failed') { dropPending(order.ref); return failPay(esc(r.message || 'M-Pesa did not complete the payment.') + ' Nothing was charged.'); }
      if (++tries < 18) { timer = setTimeout(check, 4000); return; }
      payView(`<h2 id="pay-title" tabindex="-1">We haven't heard from M-Pesa</h2><p>If you approved the request, check again before you retry, so you don't pay twice.</p><div class="waiting" hidden></div><div class="stackbtn"><button type="button" class="btn main" data-act="check-again">Check again</button><button type="button" class="btn quiet" data-act="other-pay">Change payment method</button></div>`);
      actions['check-again'] = () => waitForPhone(mine, phone);
    };
    timer = setTimeout(check, 4000);
  }
  function failPay(message) {
    clearInterval(timer); clearTimeout(timer);
    payView(`<h2 id="pay-title" tabindex="-1">Payment didn't go through</h2><div class="notice bad" role="alert">${icon('alert')}<p>${message}</p></div><p>Your order is saved. Try again, or pay another way.</p><div class="stackbtn"><button type="button" class="btn main" data-act="retry">Try again</button><button type="button" class="btn quiet" data-act="other-pay">Change payment method</button></div>`);
  }
  $('#pay').addEventListener('cancel', e => { e.preventDefault(); if ($('.phone', e.target)) failPay('You closed the request before approving it. Nothing was charged.'); else if ($('[data-act="retry"]', e.target)) closePay(); });

  // Browsers can close a dialog on a second Escape without asking. Stop the payment if that happens.
  $('#pay').addEventListener('close', () => { if (busy) { const real = order.real; closePay(); toast(real ? 'Stopped waiting. If you approve the prompt, your order will still be saved.' : 'Payment cancelled. Nothing was charged.'); } });

  // The photo licences ask for the photographers to be named, so this stays one click away on every page.
  function credits() {
    $('#guide').innerHTML = `<h2 id="guide-title" tabindex="-1">Photo credits</h2><p>Real photos from Wikimedia Commons. Open laptop by <a href="https://commons.wikimedia.org/wiki/File:DC_ROMA_AI_PC_Framework_Laptop_13_Ubuntu.jpg">VectorVoyager</a> and <a href="https://commons.wikimedia.org/wiki/File:Framework_laptop_AMD_13.jpg">lid</a> and <a href="https://commons.wikimedia.org/wiki/File:Framework_laptop_AMD_13_DIY_setup.jpg">keyboard off</a> by Thcipriani, all <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>. Inside by <a href="https://commons.wikimedia.org/wiki/File:Framework_Laptop_13_-_2023_AMD_Ryzen_-_Internal_motherboard_and_component_view.jpg">Ogidya</a> and <a href="https://commons.wikimedia.org/wiki/File:Framework-011424-4.jpg">bottom</a>, <a href="https://commons.wikimedia.org/wiki/File:Framework-011424-1.jpg">ports</a> and <a href="https://commons.wikimedia.org/wiki/File:Framework-011424-6.jpg">port cards</a> by Hdevine825, all <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. We removed the backgrounds from the open laptop and the inside, cropped and brightened the bottom and ports, and on the open laptop we removed a sticker and changed the screen picture. Our version of it is shared under the same licence. The inside photo shows the 2023 AMD model, and Intel models look a little different inside.</p>
      <p>Close-ups show the kind of part, not the exact one. Memory by <a href="https://commons.wikimedia.org/wiki/File:DDR_4_RAM_SO-DIMM_16GB_by_Micron-top_back_PNr%C2%B00841.jpg">D-Kuru</a> (a DDR4 stick) and storage by <a href="https://commons.wikimedia.org/wiki/File:2018_Pami%C4%99%C4%87_Intel_Optane_32GB.jpg">Jacek Halicki</a>, both <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>. We removed the backgrounds, changed the board colour and added our own labels, and share our versions under the same licence. The processor is our own 3D picture. AMD and Intel logos belong to their owners.</p>
      <div class="actions"><button type="button" class="btn main" data-act="guide-close">Close</button></div>`;
    $('#guide').showModal(); $('#guide-title').focus();
  }
  function guide() {
    $('#guide').innerHTML = `<h2 id="guide-title" tabindex="-1">Testing guide</h2><h3>Promo codes</h3><dl class="rows left">${Object.entries(C.promos).map(([k, p]) => row(k, p.text + (p.ends ? '. Expired, so it shows an error' : ''))).join('')}</dl>
      ${server ? `<h3>Get a real prompt</h3><p>Choose M-Pesa, enter your Safaricom number and choose Send a real prompt. It takes ${kes(server.amount)}.</p>` : ''}<h3>Make a payment succeed</h3><p>Choose M-Pesa${server ? ' with the simulated phone' : ''} and press Approve payment, or choose the test card ending 4242.</p><h3>Make a payment fail</h3><p>Choose M-Pesa and press Decline, press the low balance button, or wait 60 seconds. With a card, choose the one ending 9995 or 0069. Then press Try again, or change the payment method.</p>
      <h3>Limits to try</h3><p>Order more than 3 laptops with Ryzen AI 9. Go over ${kes(C.mpesaLimit)} to turn M-Pesa off, or over ${kes(C.cashOnDeliveryLimit)} to turn pay on delivery off. Choose Turkana County to turn express off.</p>
      <div class="actions"><button type="button" class="btn quiet" data-act="reset">Reset stock, cart and orders</button><button type="button" class="btn main" data-act="guide-close">Close</button></div>`;
    $('#guide').showModal(); $('#guide-title').focus();
  }

  function download(id) {
    const o = st().orders.find(x => x.ref === id); if (!o) return;
    const money = [['Subtotal', kes(o.t.subtotal), 1], ['Discount' + (o.t.code ? ` (${o.t.code})` : ''), (o.t.discount ? '-' : '') + kes(o.t.discount), 1], ['Delivery', kes(o.t.delivery), 1], [o.due ? 'Total to pay' : 'Total paid', kes(o.t.total), 1, 1], ['VAT at 16%, already in the total', kes(o.t.vat), 1]];
    const blob = Unda.pdf({
      title: 'Order confirmation', subtitle: `${o.ref}  |  ${o.placed}`,
      sections: [{ title: 'Order', rows: [['Order number', o.ref], ['Status', o.status]] }, { title: 'Your details', rows: o.customer }, { title: 'Delivery', rows: o.delivery }, { title: 'Payment', rows: o.payment },
        { title: 'Laptops', rows: o.lines.flatMap(l => [[`${l.qty} x Framework Laptop 13: ${l.text}`, kes((l.base + l.extra) * l.qty), 1], [`Each: base price ${kes(l.base)}, parts and warranty ${kes(l.extra)}`, '', 1]]) }, { title: 'Amount', rows: money }],
      footer: 'Unda is a simulated shop made for a university e-commerce assignment. This is not a tax receipt or proof of payment.'
    });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `Unda order ${o.ref}.pdf`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast('Order confirmation downloaded');
  }

  /* ---------- Events ---------- */
  const actions = {
    view(b) { view = b.dataset.view; part = ''; stage(); },
    unzoom() { part = ''; stage(); $('.views [data-view=inside]').focus({ preventScroll: true }); },
    focus(b) { part = b.dataset.part; stage(); $('.views [data-view=inside]').focus({ preventScroll: true }); say($('#cap').textContent); },
    qty(b) {
      const by = +b.dataset.by, id = b.dataset.id, s = st();
      if (id === 'build') { s.qty = Math.max(1, Math.min(s.qty + by, R.roomFor(s.config.cpu, s.cart, s.sold))); S.save(); redrawOptions(); say(`${s.qty}, ${kes(R.unitPrice(s.config) * s.qty)}`); return; }
      const l = s.cart.find(x => R.configKey(x.config) === id); if (!l) return;
      const max = R.roomFor(l.config.cpu, s.cart, s.sold, id);
      l.qty = by < 0 ? Math.max(1, l.qty - 1) : Math.min(l.qty + 1, Math.max(1, max)); S.save(); draw(); sayTotal();
    },
    remove(b) { const s = st(); s.cart = s.cart.filter(l => R.configKey(l.config) !== b.dataset.id); if (!s.cart.length) s.promoCode = ''; S.save(); draw(); $('#main h1').focus(); toast('Laptop removed from your cart'); },
    'to-delivery'() { $('#toast').hidden = true; go('delivery'); },
    'promo-remove'() { st().promoCode = ''; promoNote = null; S.save(); draw(); $('#promo')?.focus(); sayTotal(); },
    place, retry: startPay, 'stop-waiting'() { closePay(); toast('Stopped waiting. If you approve the prompt, your order will still be saved.'); }, 'other-pay'() { closePay(); go('payment'); },
    mpesa(b) { const r = b.dataset.r; if (r === 'ok') { clearInterval(timer); finish(order); } else failPay(r === 'decline' ? 'You declined the request on your phone. Nothing was charged.' : 'Your M-Pesa balance is too low for this payment. Nothing was charged.'); },
    print() { window.print(); }, download(b) { download(b.dataset.id); }, guide, credits,
    'more-time'() { const o = orderHere(); if (!o) return; o.until = Date.now() + STAY; S.save(); watchOrder(); say('You have 50 more seconds'); }, leave,
    'guide-close'() { $('#guide').close(); },
    forget() { S.forget(); errors = {}; if (['build', 'cart'].includes(route().name)) draw(); else go('build'); toast('Your details and orders were removed from this browser'); },
    reset() { S.reset(); $('#guide').close(); view = 'outside'; part = ''; lastRoute = ''; if (route().name === 'build') draw(); else go('build'); toast('Everything is back to the start'); }
  };
  document.addEventListener('click', e => {
    if (e.target.closest('[data-skip]')) { e.preventDefault(); $('#main').focus(); return; }
    // Clicking the option already chosen does not count as a change, but should still show that part.
    const shown = e.target.name === 'brand' ? 'cpu' : e.target.name;
    if (e.target.matches('input[type=radio]') && isPart(shown) && part !== shown) { part = shown; view = 'inside'; stage(); }
    const b = e.target.closest('[data-act]'); if (b && !b.disabled) actions[b.dataset.act](b);
    // While a part is up close, a click anywhere on the laptop side steps back out.
    else if (!b && e.target.closest('.stage.zoomed')) { part = ''; stage(); }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('dialog[open]') && $('.stage.zoomed')) { part = ''; stage(); } });

  document.addEventListener('input', e => {
    const { name, value } = e.target, s = st();
    if (e.target.matches('input[type=radio], select') || !name) return;
    if (name in s.form) s.form[name] = value; else if (name === 'mpesaPhone') s.payment.phone = value; else return;
    S.save();
    if (errors[name]) patchError(name, (name === 'mpesaPhone' ? R.validatePayment(s.payment, totals().total, s.form.method) : R.validateDelivery(s.form))[name]);
  });
  document.addEventListener('change', e => {
    const { name, value } = e.target, s = st();
    if (!name || name === 'promo') return;
    if (name in s.config || name === 'brand') {
      const r = R.settle(name === 'brand' ? { ...s.config, cpu: R.cpuForBrand(value, s.config.cpu, s.sold) } : { ...s.config, [name]: value }); s.config = r.config; configNote = r.note;
      s.qty = Math.max(1, Math.min(s.qty, R.roomFor(s.config.cpu, s.cart, s.sold)));
      if (isPart(name) || name === 'brand') { part = name === 'brand' ? 'cpu' : name; view = 'inside'; }
      S.save(); redrawOptions(); say(`${name === 'brand' ? R.choice('cpu', s.config.cpu).name + ' chosen. ' : ''}${r.note ? r.note + '. ' : ''}${kes(R.unitPrice(s.config))} each`); return;
    }
    if (['type', 'card', 'onArrival', 'mpesaMode'].includes(name)) {
      s.payment[name] = value; delete errors.type; delete errors.card; delete errors.mpesaPhone;
      if (name === 'type' && value === 'mpesa' && !s.payment.phone) s.payment.phone = s.form.phone;
      S.save(); draw(); return;
    }
    if (['county', 'method', 'pickupPoint'].includes(name)) {
      s.form[name] = value; delete errors[name];
      if (name === 'county') { delete errors.method; if (R.deliveryQuote(s.form.method, value).unavailable) { s.form.method = 'standard'; toast(`Express does not reach ${value} County yet, so we switched you to standard delivery`); } }
      if (name === 'method') { delete errors.address; delete errors.pickupPoint; }
      S.save(); draw(); if (!R.deliveryQuote(s.form.method, s.form.county).unavailable && name !== 'pickupPoint') sayTotal(); return;
    }
    // Leaving a phone field: tidy whatever format was typed into the standard one.
    if ((name === 'phone' || name === 'mpesaPhone') && R.phone(value)) {
      e.target.value = R.phoneLocal(value);
      if (name === 'phone') s.form.phone = R.phone(value); else s.payment.phone = R.phone(value);
      S.save();
    }
    // Leaving a text field: check it, but do not nag about ones left empty.
    if (name in s.form && value.trim()) patchError(name, R.validateDelivery(s.form)[name]);
    if (name === 'mpesaPhone' && value.trim()) patchError(name, R.validatePayment(s.payment, totals().total, s.form.method)[name]);
  });

  document.addEventListener('submit', e => {
    e.preventDefault(); $('#toast').hidden = true; const s = st(), kind = e.target.dataset.form;
    if (kind === 'add') {
      const k = R.configKey(s.config), room = R.roomFor(s.config.cpu, s.cart, s.sold), q = Math.min(s.qty, room); if (q < 1) return;
      const l = s.cart.find(x => R.configKey(x.config) === k); if (l) l.qty += q; else s.cart.push({ config: { ...s.config }, qty: q });
      s.qty = 1; S.save(); go('cart'); toast(q === 1 ? 'Laptop added to your cart' : `${q} laptops added to your cart`);
    }
    if (kind === 'promo') {
      const typed = $('#promo').value, r = R.checkPromo(typed, totals().subtotal, s.form.method);
      if (r.ok) { s.promoCode = r.code; promoNote = null; S.save(); draw(); $('#promo-remove').focus(); say(`${r.message}. Total ${kes(totals().total)}`); }
      else { promoNote = { ok: false, message: r.message, typed }; draw(); $('#promo').focus(); say(r.message); }
    }
    if (kind === 'delivery') {
      const er = R.validateDelivery(s.form); if (Object.keys(er).length) { s.deliveryDone = false; S.save(); return showErrors(er); }
      s.deliveryDone = true; S.save(); go('payment');
    }
    if (kind === 'payment') {
      const er = R.validatePayment(s.payment, totals().total, s.form.method); if (Object.keys(er).length) { s.paymentDone = false; S.save(); return showErrors(er); }
      s.paymentDone = true; S.save(); go('review');
    }
  });

  setInterval(watchOrder, 1000);
  document.addEventListener('visibilitychange', watchOrder);
  // The clock waits while the print window is open, then leaves time to check the printout.
  let untilBeforePrint = 0;
  window.addEventListener('beforeprint', () => { const o = orderHere(); if (o) { untilBeforePrint = o.until; o.until = Date.now() + 300000; S.save(); } });
  window.addEventListener('afterprint', () => { const o = orderHere(); if (o) { o.until = Math.max(untilBeforePrint, Date.now() + AFTER_PRINT); S.save(); watchOrder(); } });
  window.addEventListener('hashchange', () => { closePay(); draw(); });
  window.addEventListener('storage', () => { if (busy) return; S.reload(); draw(); });
  draw();
  if (Unda.mpesaServer) ask('/info').then(i => { server = i; checkLater(0); if (['payment', 'review'].includes(route().name) && !busy) draw(); }).catch(() => { /* server down: the simulated phone still works */ });
})();
