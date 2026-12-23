/* Address of the M-Pesa server in the server folder, for example 'https://unda-pay.yourname.workers.dev'.
   While this is empty, M-Pesa uses the simulated phone only.
   When you set it, also add the same address after connect-src 'self' in index.html, or the browser will block it. */
window.Unda = window.Unda || {};
Unda.mpesaServer = '';
