# Unda

A practice online checkout for one configurable laptop, the Framework Laptop 13. The website is plain HTML, CSS and JavaScript with no build step.

- `js/catalogue.js` holds the prices, stock, delivery fees, promo codes and limits
- `js/rules.js` holds the business rules, price calculation and validation
- `js/store.js` saves the cart, form and orders in the browser
- `js/receipt.js` builds the downloadable PDF
- `js/app.js` draws the pages and handles clicks and typing
- `js/config.js` holds the address of the M-Pesa server
- `server/` is the small Cloudflare Worker that sends real M-Pesa prompts and keeps the secret keys

To run the site locally, open `index.html`, or run `python -m http.server` in this folder and visit http://localhost:8000.

All prices are in KES and include VAT at 16%. No card numbers or M-Pesa PINs are ever requested. This shop is not connected to Framework, AMD or Intel.

## Credits

Photos from Wikimedia Commons. `outside.webp` is adapted from a photo by VectorVoyager and `lid.webp` and `opened.webp` are by Thcipriani, all CC BY-SA 4.0. `inside.webp` is adapted from a photo by Ogidya and `underside.webp`, `ports.webp` and `cards.webp` are by Hdevine825, all CC BY 4.0. Links and changes are listed on the product page. `part-ram.webp` is adapted from a photo by D-Kuru and `part-ssd.webp` from a photo by Jacek Halicki, both CC BY-SA 4.0. `part-chip.webp` is our own 3D render. The AMD and Intel marks come from Simple Icons and belong to their owners. The Archivo font is under the SIL Open Font License (see `fonts/LICENSE.txt`).
