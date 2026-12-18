# buytwo — Requirements (v1, post-clarify answers)

## Goal
Sell products from Egypt to customers in Yemen via an Arabic website. Orders are completed over WhatsApp with manual payment-slip verification.

## Confirmed
- Brand/site name: **buytwo**
- Sources (all Egyptian): **Amazon Egypt, Noon Egypt, Jumia Egypt, American Eagle Egypt, Defacto Egypt, Dress Code, Brantu, Style Treasure, Mitcha, Merchant app**
  - Launch with **Noon only**; add Amazon once the Noon importer is stable, then the rest, one importer per source (each can break independently)
  - Launch catalog: about **500 items** from Noon; a full refresh run should finish within 1 hour
  - Mitcha and Merchant are app-first, so import may need manual entry instead of link paste
- Language: **Arabic only** (RTL)
- Display currency: **USD**, converted from EGP using a USD rate
- Pricing: **original price + 80% margin** per item
- Multi-buy: if an order has **any two items** (different items allowed), the margin drops to **20%**
- Logistics: **$10 per order**
- Prices refresh **every morning**: the system checks **today's EGP-to-USD rate** first, then refreshes prices and stock
- Payment: **cash wallet** (number kept in config, not in the public repo); a QR code will be supplied later
- Flow: browse -> choose item -> redirect to WhatsApp -> agent asks for the payment slip -> we verify payment -> ship within **1 week**
- Legal: owner **accepts the risk** of reusing Amazon/Noon data and images
- **Cart:** customers add items to a cart; the site shows the total (with the 20% margin when the cart has 2+ items) and sends **one WhatsApp message** with the whole order
- **Orders are saved by the site:** every WhatsApp redirect creates an order record that can be listed, searched and marked (slip verified, shipped)
- **Price lock:** the customer pays the price shown when the message was sent; later source price rises are absorbed by buytwo, and an out-of-stock item is refunded or replaced
- **Catalog:** whole women's and kids' categories are imported **automatically** from the sources (about 500 items per source at launch, growing later), refreshed every morning; imported items go **live automatically** with no approval step, and an admin can hide items afterwards
- **Returns:** the customer can return an item within **10 days** if the customer pays the return shipping

## Working assumptions (shout if wrong)
- The 20% margin applies to **all items** in an order of 2 or more items, not only the second
- USD rate is fetched automatically every morning, before prices are refreshed
- Each saved order stores the customer's name, phone, city and the locked prices (the cart form collects name and phone)
- Customers can search products by Arabic title
- Orders should ship within 1 week of verified payment; the admin list marks orders still not shipped after 6 days as overdue
- Alerts (importer failures, stale rate, failed backups) go to the owner by **email**
- Daily database backup is copied off the VPS to a second server or the Hostinger backup plan, keeping at least 7 daily copies
- Deploys run from GitHub Actions on merge to the main branch
- The WhatsApp agent is a person; the site pre-fills the selected items and total in the message
- Logistics $10 is added once to the order total
- Hosting: Hostinger VPS (default)

## Example pricing
Item costs 1,000 EGP (about $20 at a given rate):
- 1 item: $20 x 1.8 + $10 = $46
- 2 items (both 1,000 EGP): $20 x 1.2 x 2 + $10 = $58

## Yemen localization (the site should feel familiar to Yemeni customers)
- **Language:** clear Arabic with a warm, friendly Yemeni tone in short messages and buttons; avoid Egyptian slang even though the products come from Egypt
- **Layout:** full RTL, large tap targets, light pages for slow mobile data; mobile-first, since most customers will arrive from WhatsApp, Facebook and Instagram
- **Prices:** **USD only** (decided by owner); no SAR or YER shown, which also avoids the Aden vs Sanaa exchange-rate problem
- **Target customers:** women and kids are the main audience (decided by owner); men's items are secondary
- **Women:** abayas, jalabiyas, dresses, hijabs and scarves, modest everyday wear, home and prayer clothing, underwear and sleepwear, shoes, bags, beauty and accessories
- **Kids:** girls, boys, babies and newborns; school wear, Eid outfits, shoes, toys and baby essentials; size/age filter (0-3m up to 14y)
- **Navigation:** home page opens on "Women" and "Kids" as the two big entries; size guide on every product page
- **Seasons:** Ramadan, Eid and back-to-school banners
- **Sourcing impact:** prefer sources strong in women's and kids' ranges (Noon, Jumia, Dress Code, Style Treasure, Defacto); American Eagle is lower priority
- **Delivery:** city picker covering Sanaa, Aden, Taiz, Ibb, Hodeidah, Mukalla and others, with the "ships within a week" promise shown clearly
- **Trust:** a short "how ordering works" strip (choose, WhatsApp, send slip, we verify, we ship), the WhatsApp number on every page, and customer reviews later
- **Payment page:** shows the cash wallet number, with the QR code once provided, and tells the customer to send the slip on WhatsApp
- **Visual style (confirmed design, Phase 5):** marketplace-style website with a red header, white category strip and delivery bar, red as the main colour, light grey background and white cards; buytwo branding only; do not reuse the national flag or any official emblem
- **WhatsApp button:** floating button on every page, opening a pre-filled message with the items, total and city

(Localization details above are my suggestions and still need the owner's approval.)

## Open Questions
### Resolved (/clarify, 2026-12-17)
- Several items per order: cart, one WhatsApp message
- Order record: the site saves every order
- Out-of-stock / price change after ordering: price locked at order
- Catalog size and curation: whole categories imported automatically, live with no approval
- Returns: within 10 days, customer pays return shipping
### Deferred
- Admin panel scope beyond order list and hiding items: decide in Phase 2 planning
- Who pays for a wrong or damaged item sent by buytwo (not stated; assumed buytwo): confirm before launch
- Exact categories to import per source: decide when each importer is built
