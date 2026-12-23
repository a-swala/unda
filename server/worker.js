/* Unda M-Pesa server, for Cloudflare Workers.
   It keeps the secret keys, sends the real M-Pesa prompt, and asks the provider whether it was paid.
   The amount is set here (AMOUNT), never by the browser, so nobody can change what a phone is asked for.
   The customer types their PIN on their own phone. It never reaches this server or the website. */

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
  async token(env) {
    const r = await call(this.base(env) + '/oauth/v1/generate?grant_type=client_credentials', { headers: { authorization: 'Basic ' + b64(env.DARAJA_KEY + ':' + env.DARAJA_SECRET) } });
    if (!r.data.access_token) throw new Error('Safaricom did not accept the keys');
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
        if (!/^UND-\d{6}-[A-Z0-9]{5}$/.test(ref)) return reply({ error: 'That order number is not valid.' }, 400, site);
        // Stops anyone using the shop to flood a phone with prompts.
        const ip = request.headers.get('cf-connecting-ip') || 'unknown';
        const [a, b] = await Promise.all([env.PHONE_LIMIT.limit({ key: phone }), env.IP_LIMIT.limit({ key: ip })]);
        if (!a.success || !b.success) return reply({ error: 'Too many requests. Wait a minute, then try again.' }, 429, site);
        return reply({ id: await provider.pay(env, phone, amount, ref, url.origin), amount }, 200, site);
      }
      if (url.pathname === '/status') {
        const id = url.searchParams.get('id') || '';
        if (!/^[\w-]{6,80}$/.test(id)) return reply({ error: 'Unknown payment' }, 400, site);
        return reply(await provider.status(env, id), 200, site);
      }
      return reply({ error: 'Not found' }, 404, site);
    } catch (e) {
      console.error(e.message);   // details stay in the server log
      return reply({ error: "M-Pesa isn't responding right now. If a prompt still appears on your phone, decline it, then try again." }, 502, site);
    }
  }
};
