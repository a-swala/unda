# Unda

A practice online checkout for one configurable laptop, the Framework Laptop 13. The website is plain HTML, CSS and JavaScript with no build step.

- `js/catalogue.js` holds the prices, stock, delivery fees, promo codes and limits
- `js/rules.js` holds the business rules, price calculation and validation
- `js/store.js` saves the cart, form and orders in the browser
- `js/receipt.js` builds the downloadable PDF
- `js/app.js` draws the pages and handles clicks and typing
- `js/config.js` holds the address of the M-Pesa server
- `server/` is the small Cloudflare Worker that sends real M-Pesa prompts and keeps the secret keys

The browser keeps the cart and orders, so an order page or PDF is not proof of payment. Names and addresses are cleared from the form after each order. The order page closes after 50 seconds, unless the customer asks for more time, and the order is then deleted from the browser. Any order that was never opened is deleted after 30 days.

## Turning on real M-Pesa prompts

1. In `server/`, add the keys listed in `wrangler.toml` with `npx wrangler secret put NAME`. Include `ALLOWED_PHONES`, because only those numbers can get a prompt.
2. Run `npx wrangler deploy`.
3. Put the address it prints in `js/config.js`, and after `connect-src 'self'` in `index.html`.

For a public shop, replace the phone list with a bot check such as Cloudflare Turnstile, and work out prices and save orders on the server.

## Running it locally

To run the site locally, open `index.html`, or run `python -m http.server` in this folder and visit http://localhost:8000.

All prices are in KES and include VAT at 16%. No card numbers or M-Pesa PINs are ever requested. This shop is not connected to Framework, AMD or Intel.

## Credits

Photos from Wikimedia Commons. `outside.webp` is adapted from a photo by VectorVoyager and `lid.webp` and `opened.webp` are by Thcipriani, all CC BY-SA 4.0. `inside.webp` is adapted from a photo by Ogidya and `underside.webp`, `ports.webp` and `cards.webp` are by Hdevine825, all CC BY 4.0. Links and changes are listed under Photo credits at the bottom of every page. `part-ram.webp` is adapted from a photo by D-Kuru and `part-ssd.webp` from a photo by Jacek Halicki, both CC BY-SA 4.0. `part-chip.webp` is our own 3D render. The AMD and Intel marks come from Simple Icons and belong to their owners. The Archivo font is under the SIL Open Font License (see `fonts/LICENSE.txt`).
