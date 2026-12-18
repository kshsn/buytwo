# Plan Report — buytwo

## Solution Overview
buytwo is an Arabic-only (RTL), mobile-first online store for customers in Yemen, focused on women and kids. Its catalog is imported automatically from Egyptian shops: Amazon Egypt and Noon Egypt at launch, with Jumia, Dress Code, Defacto and others added later.

A customer fills a cart. The site saves the order and opens one pre-filled WhatsApp message. A person asks for the payment slip (cash wallet), verifies that the money arrived, buys the items in Egypt and ships to Yemen within one week.

**Pricing (USD only):**
- 1 item: `EGP price converted to USD x 1.8` (80% margin)
- 2 or more items in the cart: each item `x 1.2` (20% margin)
- Plus **$10 logistics once per order**
- Example: a 1,000 EGP item at about $20 costs $46 alone, or $58 for two such items

**Morning refresh:** every morning (default 06:00 Cairo time, to confirm) the system fetches today's EGP-to-USD rate, then refreshes prices and stock and recalculates all USD prices. If the rate fetch fails it keeps yesterday's rate and alerts the admin.

**Price lock:** an order keeps the price shown when the WhatsApp message was sent. Later source price rises are absorbed by buytwo.

## Epic Breakdown
Phase 4 grouped the 11 planned epics into 5 (see `.claude/epics/`).

| Epic | Description | Effort |
|------|-------------|--------|
| 001 Foundation and catalog | Setup, deploy pipeline, product data model with price history, admin hide/unhide, images on our storage | Medium |
| 002 Importers and pricing | Noon importer (launch), filters and Arabic source titles, pricing engine, morning refresh with rate check, alerts; Amazon after launch; more sources post-launch | Large |
| 003 Storefront for Yemen | Arabic RTL website: home, categories, kids age filter, product page with size guide, search, city picker, payment page, banners, WhatsApp button | Large |
| 004 Cart, WhatsApp and orders | Cart, 2+ item rule, saved order with name, phone, city and locked prices, one WhatsApp message, return policy | Medium |
| 005 Admin and operations | Login, accounts, order list and statuses (with overdue flag), returns, rate and importer health, bulk hide, backups, monitoring, security | Large |

Delivery order: 001, 002 (Noon), 003, 004, 005, then Amazon and the other sources after launch.

## Key Decisions
- Arabic-only RTL site; USD-only prices (no SAR or YER)
- Women and kids are the main audience; men's items are secondary
- Whole categories imported automatically and live with no approval step; admin can hide items afterwards
- Cart with one WhatsApp message for the whole order; the site saves every order
- WhatsApp by click-to-chat link, no bot (the agent is a person)
- Pricing rules (80%, 20%, $10, 2-item threshold) stored in config
- Product images copied to our own storage, not hotlinked
- Wallet number and QR code kept in config, never in the public repo
- Returns accepted within 10 days if the customer pays return shipping
- Launch with Noon only (about 500 items), then Amazon, then the other sources; hosting on Hostinger VPS
- Alerts by email; backups copied off the VPS to a second server or the Hostinger backup plan

## Risks & Mitigations
| Risk | Mitigation |
|------|------------|
| Amazon/Noon block or break automated importing of thousands of items | Polite crawling, one importer per source, alerts, last good data kept, manual fallback |
| Source site terms and copyright (owner accepted the risk) | Fast hide and takedown path |
| Auto-published items with wrong sizes, bad images or unsuitable products | Basic automatic filters, admin bulk-hide |
| EGP changes or source price rises after an order | Margin acts as buffer; buy the same day the payment is verified |
| Flat $10 may not cover bulky or heavy kids' items | Owner to decide size/weight limits or a higher fee |
| Source sites deliver only inside Egypt | Egypt receiving address or agent and a Yemen shipping partner needed |
| Fake or edited payment slips | Confirm money arrived in the wallet before buying |
| Titles may come in English | Read the Arabic version of each source page and keep its title; items with no Arabic title stay hidden |
| WhatsApp number banned or reported | Backup number; orders saved on the site |
| Wrong sizes lead to returns | Size guide on every product; 10-day return policy |

## Out of Scope
- Online card or wallet payment on the site (payment is by wallet transfer and slip on WhatsApp)
- WhatsApp bot or API automation
- SAR or YER prices, and any language other than Arabic
- Mobile apps (website only)
- Customer accounts and reviews at launch (reviews later)
- Delivery tracking inside the site
- Importer sources other than Noon until after launch

## Success Criteria
- A customer can browse, fill a cart and send an order on WhatsApp in under 3 minutes on a mobile phone
- Prices shown match `EGP / rate x 1.8` (or `x 1.2` with 2+ items) plus $10, and refresh every morning with the day's rate
- Every WhatsApp order has a saved record in the admin list with its locked prices
- Admin can mark orders slip verified and shipped, and can hide any product in one action
- Orders are shipped within one week of verified payment
- The Noon importer runs daily with failures alerting the admin
- The site works fully in Arabic RTL on a slow mobile connection

## Still Needed From the Owner
- Who receives parcels in Egypt, and the shipping partner to Yemen
- Whether bulky items cost more than $10
- Who pays for a wrong or damaged item sent by buytwo
- The WhatsApp number, the wallet QR code and the morning refresh time
