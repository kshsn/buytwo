# WhatsApp automation (Cloud API)

The site answers customers automatically and sends order status updates. It stays off until all four
settings below exist in the server `.env`; with none set the site works exactly as before.

## What it does
| When | What the customer gets |
|---|---|
| Sends the order message from the site | Order received, the total, wallet number, what happens next |
| Asks about payment / delivery / returns / price | The matching answer, instantly |
| Sends a slip photo | Thanks, an agent will verify |
| Anything else | One welcome message per day; then a person answers |
| Admin moves order to **verified / bought / shipped** | The approved template message |

Slip verification stays with a person. The robot never confirms a payment.

## Settings (server `.env` only, never in the repo)
```
WHATSAPP_TOKEN=          # permanent system-user token
WHATSAPP_PHONE_ID=       # Phone number ID from Meta
WHATSAPP_APP_SECRET=     # App secret (checks that webhooks come from Meta)
WHATSAPP_VERIFY_TOKEN=   # any long random text you choose
```
`WALLET_NUMBER` (already used) is the number sent to customers in the order reply.

## Meta setup (done by the account owner)
1. developers.facebook.com → create an app (type Business) → add **WhatsApp**.
2. Link it to the "Gatehub store" business portfolio.
3. WhatsApp → API setup → **add the business number** and verify it with the code Meta sends. Choose
   coexistence if offered, so the Business app keeps working on the same number.
4. Business settings → System users → create one, give it the WhatsApp app, generate a token with
   `whatsapp_business_messaging` and `whatsapp_business_management` (this is `WHATSAPP_TOKEN`).
5. WhatsApp → Configuration → webhook: callback URL `https://gatehub.store/api/whatsapp/webhook`,
   verify token = `WHATSAPP_VERIFY_TOKEN`, subscribe to **messages**.
6. WhatsApp → Message templates → create the three below (language **Arabic**, category **Utility**).

## Templates to submit (names and texts must match exactly)
| Name | Text |
|---|---|
| `gatehub_payment_confirmed` | وصلنا التحويل وتم تأكيد الدفع ✅ سنشتري طلبك {{1}} من مصر الآن، ويصلك خلال أسبوع من تأكيد الدفع. |
| `gatehub_order_bought` | تم شراء طلبك {{1}} من مصر وهو الآن في طريقه إلينا. سنخبرك عند الشحن. |
| `gatehub_order_shipped` | تم شحن طلبك {{1}} إلى {{2}}. سنتواصل معك عند وصوله. الإرجاع خلال ١٠ أيام من الاستلام. |

`{{1}}` is the order number (GH-00012), `{{2}}` the city. The source of truth is
`src/lib/whatsapp-templates.ts`.

## Notes
- Messages after 24 hours from the customer's last message must be templates, which is why the status
  updates use them.
- Customers' phone numbers are read as Yemeni (+967) unless they type another country code.
- If a send fails, the order status still changes; check the web log for "whatsapp send failed".
