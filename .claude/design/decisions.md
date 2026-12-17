# buytwo — Design Decisions (Phase 5)

Designs live in Claude (not Figma), by the owner's choice: https://claude.ai/artifact/52qK7FEmqbPuR5eUCiKiEn
(An unused empty Figma file "buytwo — Store Design" exists in the owner's Figma drafts and can be deleted.)

## Screens (confirmed by owner)
| # | Screen | Covers |
|---|--------|--------|
| 1 | Home | Top menu bar, hero with Women and Kids, categories, popular products, how-it-works, footer, WhatsApp button |
| 2 | Kids category | Filter sidebar (category, age 0-3m to 14y), product grid in USD, pagination |
| 3 | Product page | Size picker, size guide table, delivery and 10-day return notes |
| 4 | Cart | Discounted prices with the 1.8x price struck through, $10 shipping, total, name/phone/city |
| 5 | Order sent | Saved order number, pre-filled WhatsApp message preview, next steps |
| 6 | Payment | Amount, wallet number (placeholder), QR slot, slip instructions |
| 7 | Admin orders | Today's rate and refresh time, importer health, order statuses |

## Look
- Responsive website (desktop first, adapts to phone width), Arabic RTL, Cairo font; marketplace-style layout with a red header, category strip and delivery bar, red as the main colour (in place of yellow), light grey background, white cards; no flag or emblem; buytwo name only
- WhatsApp green only for the WhatsApp actions
- Wallet number and QR are placeholders; the real number stays in config, not in this repo
- Product photos are picture slots until the importer supplies real images
