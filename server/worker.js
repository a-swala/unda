/* Unda M-Pesa server, for Cloudflare Workers.
   It keeps the secret keys, sends the real M-Pesa prompt, and asks the provider whether it was paid.
   The amount is set here (AMOUNT), never by the browser, so nobody can change what a phone is asked for.
   The customer types their PIN on their own phone. It never reaches this server or the website.
   Real prompts go only to the numbers in ALLOWED_PHONES. The website address check below stops other
   websites, but a script can fake it, so it is not enough on its own to protect strangers' phones. */

const reply = (body, status, origin) => new Response(JSON.stringify(body), {
  status, headers: { 'content-type': 'application/json', 'access-control-allow-origin': origin, 'access-control-allow-headers': 'content-type', vary: 'origin' }
});
const kenyanPhone = raw => { const m = String(raw || '').replace(/[\s().+-]/g, '').match(/^(?:(?:00)?254)?0?([17]\d{8})$/); return m ? '254' + m[1] : ''; };
const FAILED = {
  1: 'Your M-Pesa balance is too low for this payment.', 1032: 'You cancelled the request on your phone.',
  1037: "We couldn't reach your phone. Check that it is on and has signal.", 1019: 'The request expired before it was approved.',
  2001: 'The M-Pesa PIN was wrong.', 1001: 'Your phone is busy with another M-Pesa request. Wait a minute and try again.'
};
const b64 = s => btoa(s);

async function call(url, options) {
  const r = await fetch(url, { ...options, signal: AbortSignal.timeout(20000) });
  let data = {}; try { data = await r.json(); } catch { /* not JSON */ }
  return { ok: r.ok, status: r.status, data };
}

/* Safaricom's own API. MODE is "sandbox" for testing or "live" with your own Till or Paybill. */
const daraja = {
  base: env => env.MODE === 'live' ? 'https://api.safaricom.co.ke' : 'https://sandbox.safaricom.co.ke',
  saved: null,   // Safaricom's token lasts an hour, so it is reused instead of asking each time
  async token(env) {
    if (this.saved && this.saved.key === env.DARAJA_KEY + env.MODE && this.saved.until > Date.now()) return this.saved.token;
    const r = await call(this.base(env) + '/oauth/v1/generate?grant_type=client_credentials', { headers: { authorization: 'Basic ' + b64(env.DARAJA_KEY + ':' + env.DARAJA_SECRET) } });
    if (!r.data.access_token) throw new Error('Safaricom did not accept the keys');
    this.saved = { key: env.DARAJA_KEY + env.MODE, token: r.data.access_token, until: Date.now() + (Number(r.data.expires_in) || 0) * 1000 - 60000 };
    return r.data.access_token;
  },
  signed(env) {
    const time = new Date(Date.now() + 3 * 36e5).toISOString().replace(/\D/g, '').slice(0, 14);   // Kenyan time
    return { BusinessShortCode: env.SHORTCODE, Password: b64(env.SHORTCODE + env.DARAJA_PASSKEY + time), Timestamp: time };
  },
  async post(env, path, body) {
    return call(this.base(env) + path, { method: 'POST', headers: { authorization: 'Bearer ' + await this.token(env), 'content-type': 'application/json' }, body: JSON.stringify({ ...this.signed(env), ...body }) });
  },
  async pay(env, phone, amount, ref, self) {
    const till = !!env.TILL;   // for a Till, SHORTCODE is the store number and TILL is the Till number
    const r = await this.post(env, '/mpesa/stkpush/v1/processrequest', {
      TransactionType: till ? 'CustomerBuyGoodsOnline' : 'CustomerPayBillOnline', Amount: amount, PartyA: phone, PartyB: till ? env.TILL : env.SHORTCODE,
      PhoneNumber: phone, CallBackURL: self + '/callback', AccountReference: ref.slice(-12), TransactionDesc: 'Unda order'
    });
    if (String(r.data.ResponseCode) !== '0') throw new Error(r.data.errorMessage || r.data.ResponseDescription || 'Safaricom refused the request');
    return r.data.CheckoutRequestID;
  },
  async status(env, id) {
    const { data } = await this.post(env, '/mpesa/stkpushquery/v1/query', { CheckoutRequestID: id });
    // No result yet, or 4999, means the customer has not answered.
    if (data.ResultCode === undefined || String(data.ResultCode) === '4999') return { state: 'pending' };
    const code = String(data.ResultCode);
    return code === '0' ? { state: 'paid' } : { state: 'failed', message: FAILED[code] || 'M-Pesa did not complete the payment.' };
  }
};

/* PayHero. It sends the money to the Till, Paybill or bank account linked to CHANNEL_ID. */
const payhero = {
  head: env => ({ authorization: 'Basic ' + b64(env.PAYHERO_USER + ':' + env.PAYHERO_PASS), 'content-type': 'application/json' }),
  async pay(env, phone, amount, ref, self) {
    const r = await call('https://backend.payhero.co.ke/api/v2/payments', { method: 'POST', headers: this.head(env), body: JSON.stringify({ amount, phone_number: '0' + phone.slice(3), channel_id: Number(env.CHANNEL_ID), provider: 'm-pesa', external_reference: ref, callback_url: self + '/callback' }) });
    if (!r.data.reference) throw new Error(r.data.error_message || r.data.message || 'PayHero refused the request');
    return r.data.reference;
  },
  async status(env, id) {
    const { data } = await call('https://backend.payhero.co.ke/api/v2/transaction-status?reference=' + encodeURIComponent(id), { headers: this.head(env) });
    if (data.status === 'SUCCESS') return { state: 'paid' };
    if (data.status === 'FAILED') return { state: 'failed', message: 'M-Pesa did not complete the payment.' };
    return { state: 'pending' };
  }
};

/* Remembers which payments belong to which order, and how many prompts each phone got today.
   One object handles every request in turn, so two requests can't both slip under a limit. */
const DAY = 864e5, KEEP = 7 * DAY, PROMPTS_PER_DAY = 10;
export class Ledger {
  constructor(state) { this.store = state.storage; }
  async fetch(request) {
    const q = await request.json(), key = 'order:' + q.ref, now = Date.now();
    let out = null;
    if (q.do === 'get') out = await this.store.get(key) || null;
    if (q.do === 'count') {
      const k = 'phone:' + q.phone + ':' + new Date(now + 3 * 36e5).toISOString().slice(0, 10), n = (await this.store.get(k))?.n || 0;
      out = { ok: n < PROMPTS_PER_DAY };
      if (out.ok) await this.store.put(k, { n: n + 1, at: now });
    }
    if (q.do === 'add') {
      const order = await this.store.get(key) || { tries: [] };
      order.tries.push({ id: q.id, amount: q.amount, at: now, state: 'pending' }); order.at = now;
      await this.store.put(key, order);
    }
    if (q.do === 'settle') {
      const order = await this.store.get(key), t = order?.tries.find(x => x.id === q.id);
      if (t && t.state === 'pending') { t.state = q.state; t.message = q.message; await this.store.put(key, order); }
    }
    if (q.do !== 'get' && !await this.store.getAlarm()) await this.store.setAlarm(now + DAY);
    return Response.json(out);
  }
  // Once a day, forget anything older than a week. Phone numbers are personal.
  async alarm() {
    const all = await this.store.list();
    for (const [k, v] of all) if (v.at < Date.now() - KEEP) { await this.store.delete(k); all.delete(k); }
    if (all.size) await this.store.setAlarm(Date.now() + DAY);
  }
}
const ledger = async (env, q) => (await env.LEDGER.get(env.LEDGER.idFromName('unda')).fetch('https://ledger/', { method: 'POST', body: JSON.stringify(q) })).json();

/* Where an order's payment stands. Asks the provider only about prompts that have no answer yet. */
async function orderState(env, provider, ref) {
  const order = await ledger(env, { do: 'get', ref });
  if (!order) return null;
  for (const t of order.tries) {
    if (t.state !== 'pending' || order.tries.some(x => x.state === 'paid')) continue;
    const r = await provider.status(env, t.id);
    if (r.state !== 'pending') { Object.assign(t, r); await ledger(env, { do: 'settle', ref, id: t.id, ...r }); }
  }
  const t = order.tries.find(x => x.state === 'paid') || order.tries.find(x => x.state === 'pending') || order.tries.at(-1);
  return { ref, state: t.state, message: t.message, amount: t.amount, at: t.at };
}

const REF = /^UND-\d{6}-[A-Z0-9]{5}$/;

export default {
  async fetch(request, env) {
    const url = new URL(request.url), site = env.SITE_ORIGIN;
    if (url.pathname === '/callback') return new Response('ok');   // results are confirmed by asking the provider, not by trusting this
    if (request.method === 'OPTIONS') return reply({}, 200, site);
    if (request.headers.get('origin') !== site) return reply({ error: 'Not allowed' }, 403, site);

    const provider = env.PROVIDER === 'payhero' ? payhero : daraja;
    const amount = Math.min(250000, Math.max(1, Math.floor(Number(env.AMOUNT) || 1)));
    try {
      if (url.pathname === '/info') return reply({ amount, test: env.PROVIDER !== 'payhero' && env.MODE !== 'live' }, 200, site);

      if (url.pathname === '/pay' && request.method === 'POST') {
        let body = {}; try { body = await request.json(); } catch { /* handled below */ }
        const phone = kenyanPhone(body?.phone), ref = String(body?.ref || '');
        if (!phone) return reply({ error: 'Enter a Kenyan mobile number.' }, 400, site);
        if (!REF.test(ref)) return reply({ error: 'That order number is not valid.' }, 400, site);
        // Stops anyone using the shop to flood a phone with prompts.
        const ip = request.headers.get('cf-connecting-ip') || 'unknown';
        const [a, b] = await Promise.all([env.PHONE_LIMIT.limit({ key: phone }), env.IP_LIMIT.limit({ key: ip })]);
        if (!a.success || !b.success) return reply({ error: 'Too many requests. Wait a minute, then try again.' }, 429, site);
        if (!String(env.ALLOWED_PHONES || '').split(',').map(kenyanPhone).includes(phone)) return reply({ error: 'Real prompts only go to test numbers on our list. Use the simulated phone instead.' }, 403, site);
        // Never ask twice for one order: it may be paid already, or the last prompt may still be on the phone.
        const before = await orderState(env, provider, ref);
        if (before?.state === 'paid') return reply({ ref, amount: before.amount }, 200, site);
        if (before?.state === 'pending' && Date.now() - before.at < 90000) return reply({ error: 'A prompt for this order is already on your phone. Answer it, or wait a minute and try again.' }, 409, site);
        if (!(await ledger(env, { do: 'count', phone })).ok) return reply({ error: 'This number has had too many prompts today. Try again tomorrow.' }, 429, site);
        const id = await provider.pay(env, phone, amount, ref, url.origin);
        await ledger(env, { do: 'add', ref, id, amount });
        return reply({ ref, amount }, 200, site);
      }
      if (url.pathname === '/status') {
        const ref = url.searchParams.get('ref') || '';
        if (!REF.test(ref)) return reply({ error: 'Unknown order' }, 400, site);
        const ip = request.headers.get('cf-connecting-ip') || 'unknown';
        if (!(await env.STATUS_LIMIT.limit({ key: ip })).success) return reply({ error: 'Too many requests. Wait a minute, then try again.' }, 429, site);
        const now = await orderState(env, provider, ref);
        return now ? reply(now, 200, site) : reply({ error: 'Unknown order' }, 404, site);
      }
      return reply({ error: 'Not found' }, 404, site);
    } catch (e) {
      console.error(e.message);   // details stay in the server log
      return reply({ error: "M-Pesa isn't responding right now. If a prompt still appears on your phone, decline it, then try again." }, 502, site);
    }
  }
};
