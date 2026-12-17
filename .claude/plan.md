# buytwo — Plan (Phase 2 draft)

## 1. Proposed solution
An Arabic-only (RTL), mobile-first online store for customers in Yemen, focused on women and kids. The catalog is imported automatically from Egyptian shops (launch: Amazon Egypt and Noon Egypt). Prices are converted from EGP to USD and marked up by 80% (20% when the cart has 2+ items), plus a $10 logistics fee per order. The customer fills a cart, the site saves the order, then opens WhatsApp with one pre-filled message. A person asks for the payment slip (cash wallet), verifies it, buys the items in Egypt and ships to Yemen within a week.

## 2. Data flow
1. **Importer** reads chosen women's and kids' categories from each source and stores products (title, images, variants/sizes, EGP price, stock, source link).
2. **Morning refresh job (once every morning, default 06:00 Cairo time, time to be confirmed)** first fetches **today's EGP-to-USD rate**, then updates EGP prices and stock and recalculates every USD price with that rate; items that disappear are hidden. The rate and the refresh time are shown in the admin area, and if the rate fetch fails the system keeps yesterday's rate and raises an alert instead of publishing wrong prices.
3. **Storefront** shows products in USD only: `price = EGP / rate x 1.8`.
4. **Cart** recalculates: 2+ items -> each item at `x 1.2`; adds $10 once per order.
5. **Checkout** saves an order (items, locked prices, total, customer name, city, phone) and opens a WhatsApp link with the order text and order number.
6. **Admin** lists orders and sets status: new -> slip received -> verified -> bought -> shipped. Admin can also hide products.
7. **Price lock:** the order stores the prices shown at send time; later source changes never alter the order.

## 3. Key technical decisions (high level; stack is chosen in Phase 6)
- Web app with a public storefront, an admin area, and a background worker for imports and refresh.
- One importer module per source behind a common interface, so each source can fail or be added without touching the rest.
- Database stores products, price history, rates, orders and order status.
- Product images served from our own storage or CDN copies, not hotlinked, so pages stay fast and don't break.
- WhatsApp handled by a click-to-chat link with a pre-filled message (no WhatsApp API, no bot) because the agent is a person.
- Pricing rules live in config (80%, 20%, $10, 2-item threshold) so they can change without code.
- Hosting: Hostinger VPS (default).
- Wallet number and QR code are kept in config, never committed to the public repo.

## 4. Risks and open questions
| # | Risk | Likelihood / impact | Mitigation |
|---|------|---------------------|------------|
| 1 | Amazon/Noon block or break automated scraping (thousands of items, daily) | High / High | Slow, polite crawling; per-source importer; alert when an importer fails; keep last good data; fall back to manual entry |
| 2 | Terms and copyright of source sites (owner accepted the risk) | Medium / High | Keep images and titles attributable internally; fast "hide item" and takedown path |
| 3 | Items go live automatically with no review: wrong sizes, bad images, banned or unsuitable products | High / Medium | Basic automatic filters (missing price/image, blocked keywords); admin bulk-hide; reports |
| 4 | EGP falls or prices rise between order and purchase (price lock) | Medium / Medium | 80%/20% margin is the buffer; buy the same day the slip is verified; track margin per order |
| 5 | Flat $10 logistics may not cover bulky or heavy items (kids' items, strollers, etc.) | Medium / Medium | Decision needed: weight/size limits or higher fee for bulky items |
| 6 | Source sites deliver within Egypt only, so someone must receive, check and ship parcels to Yemen | High / High | Need an Egypt receiving address/agent and a shipping partner to Yemen |
| 7 | Fake or edited payment slips | Medium / High | Verify the money arrived in the wallet before buying, not just the image |
| 8 | Product titles and descriptions are in English or Egyptian Arabic | High / Medium | Read the Arabic version of each source page and keep its title (no translation step); items with no Arabic title stay hidden |
| 9 | One WhatsApp number can be reported or banned | Low / High | Keep a backup number; order data lives on the site, not only in chat |
| 10 | Sizes differ between brands; wrong size leads to returns | High / Medium | Size guide on every product; 10-day return policy (customer pays shipping) |

Open items still needed from the owner: who receives and ships parcels in Egypt, the Yemen shipping partner, whether bulky items need a higher fee, who pays for a wrong or damaged item sent by buytwo, and the WhatsApp number.

## 5. Suggested epics (names only)
| # | Epic | Effort |
|---|------|--------|
| 1 | Project foundation, hosting and deployment pipeline | Small |
| 2 | Catalog data model and admin product hiding | Medium |
| 3 | Importer: Noon Egypt (women and kids) | Large |
| 4 | Importer: Amazon Egypt (women and kids) | Large |
| 5 | Pricing engine, daily USD rate check and morning refresh job | Medium |
| 6 | Arabic RTL storefront (home, categories, product page, size guide) | Large |
| 7 | Cart, discount rule and WhatsApp order message | Medium |
| 8 | Order records and admin order management | Medium |
| 9 | Yemen localization and trust content (city picker, how-it-works, payment page, banners) | Small |
| 10 | Monitoring, importer alerts, backups and launch hardening | Medium |
| 11 | Additional source importers (Jumia, Dress Code, Defacto, etc.), one per source | Large (repeating) |

## 6. Suggested delivery order
Epics 1 -> 2 -> 5 -> 3 -> 6 -> 7 -> 8 -> 9 -> 4 -> 10 (launch with Noon first, then add Amazon), then Epic 11 per source.
