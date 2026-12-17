# buytwo — Requirements (v1, post-clarify answers)

## Goal
Sell products from Egypt to customers in Yemen via an Arabic website. Orders are completed over WhatsApp with manual payment-slip verification.

## Confirmed
- Brand/site name: **buytwo**
- Sources: **Amazon Egypt and Noon Egypt only**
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

## Open (non-blocking, decide in Phase 2)
- Admin panel scope: product import, order list, "slip verified" status
- Out-of-stock handling when the source item disappears
- Whether the order lives only in WhatsApp or is also logged in the site database
