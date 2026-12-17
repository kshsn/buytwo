# buytwo — Requirements (v1, post-clarify answers)

## Goal
Sell products from Egypt to customers in Yemen via an Arabic website. Orders are completed over WhatsApp with manual payment-slip verification.

## Confirmed
- Brand/site name: **buytwo**
- Sources (all Egyptian): **Amazon Egypt, Noon Egypt, Jumia Egypt, American Eagle Egypt, Defacto Egypt, Dress Code, Brantu, Style Treasure, Mitcha, Merchant app**
  - Launch with Amazon + Noon; add the rest as importers in later epics (one importer per source, each can break independently)
  - Mitcha and Merchant are app-first, so import may need manual entry instead of link paste
- Language: **Arabic only** (RTL)
- Display currency: **USD**, converted from EGP using a USD rate
- Pricing: **original price + 80% margin** per item
- Multi-buy: if an order has **any two items** (different items allowed), the margin drops to **20%**
- Logistics: **$10 per order**
- Prices refresh **every 24 hours** (price and USD rate)
- Payment: **cash wallet** (number kept in config, not in the public repo); a QR code will be supplied later
- Flow: browse -> choose item -> redirect to WhatsApp -> agent asks for the payment slip -> we verify payment -> ship within **1 week**
- Legal: owner **accepts the risk** of reusing Amazon/Noon data and images

## Working assumptions (shout if wrong)
- The 20% margin applies to **all items** in an order of 2 or more items, not only the second
- USD rate is fetched automatically each 24h with the prices
- Products are added by pasting an Amazon Egypt or Noon Egypt link; a daily job refreshes price and availability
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
- **Prices:** show USD with a SAR equivalent. Showing YER needs a decision, because Yemen has more than one exchange rate (Aden vs Sanaa); do not show YER until the rate is chosen
- **Categories:** put modest wear first (abayas, jalabiyas, thobes, hijabs, kids), then everyday clothing; add Ramadan, Eid and back-to-school seasonal banners
- **Delivery:** city picker covering Sanaa, Aden, Taiz, Ibb, Hodeidah, Mukalla and others, with the "ships within a week" promise shown clearly
- **Trust:** a short "how ordering works" strip (choose, WhatsApp, send slip, we verify, we ship), the WhatsApp number on every page, and customer reviews later
- **Payment page:** shows the cash wallet number, with the QR code once provided, and tells the customer to send the slip on WhatsApp
- **Visual style:** warm earthy colours and subtle Yemeni geometric patterns (such as the Sanaa window designs); do not reuse the national flag or any official emblem
- **WhatsApp button:** floating button on every page, opening a pre-filled message with the items, total and city

(Localization details above are my suggestions and need your approval; the wallet provider names and exchange-rate choice are still open.)

## Open (non-blocking, decide in Phase 2)
- Which exchange rate to use for YER, if shown at all
- Admin panel scope: product import, order list, "slip verified" status
- Out-of-stock handling when the source item disappears
- Whether the order lives only in WhatsApp or is also logged in the site database
