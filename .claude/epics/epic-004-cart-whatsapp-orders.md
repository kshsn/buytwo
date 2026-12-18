# Epic 004 — Cart, WhatsApp and Orders

**Status:** Done (rate limit is in-memory; checked by tests and build, cart not yet viewed in a browser)
**Phase:** 7 — Build

---

## Goal
A customer fills a cart, and one tap saves the order with locked prices and opens one pre-filled WhatsApp message to a person.

---

## Stories

### US-001 — Cart
**As a** customer, **I want to** add, change and remove items in a cart **so that** I can order several things at once.

#### Acceptance Criteria
- [ ] Given a product with a size, when added, then the cart shows it with size, quantity and USD price
- [ ] Given a cart, when quantity changes or an item is removed, then totals update immediately
- [ ] Given the browser is closed and reopened on the same device, when the cart opens, then items are still there

#### Edge Cases
- [ ] Empty cart: Arabic empty message and the send button is disabled
- [ ] No login needed
- [ ] Network failure: the cart works from local data and prices re-check on send
- [ ] Same item and size added twice: one line with quantity 2

**Status:** Done (rate limit is in-memory; checked by tests and build, cart not yet viewed in a browser)

---

### US-002 — Cart totals and 2+ item rule
**As a** customer, **I want to** see my total with the discount for 2 or more items **so that** I know the exact price.

#### Acceptance Criteria
- [ ] Given 1 item at base $20, when shown, then item $36 + $10 logistics = $46
- [ ] Given 2 items at base $20 each, when shown, then items $24 each + $10 once = $58
- [ ] Given the cart goes from 2 items to 1, when updated, then the price returns to the x 1.8 rule

#### Edge Cases
- [ ] Item with missing price (hidden meanwhile): removed with an Arabic notice
- [ ] No login needed
- [ ] Today's rate unavailable: the last stored rate is used
- [ ] Quantity 2 of one item counts as 2+ items

**Status:** Done (rate limit is in-memory; checked by tests and build, cart not yet viewed in a browser)

---

### US-003 — Send order: saved record and one WhatsApp message
**As a** customer, **I want to** send my order on WhatsApp **so that** an agent can take my payment slip.

#### Acceptance Criteria
- [ ] Given a cart, a name, a phone number and a chosen city, when "send" is tapped, then an order with a unique number, the name, phone, city, locked item prices and total is saved before WhatsApp opens
- [ ] Given the order saved, when WhatsApp opens, then one click-to-chat message contains items (each with its item code and source link), sizes, total, city and order number
- [ ] Given the order is saved, when later prices change, then the order keeps its locked prices

#### Edge Cases
- [ ] No city, name or phone entered: the missing field is highlighted and sending is blocked
- [ ] Phone number not in a valid format: an Arabic error is shown and sending is blocked
- [ ] No login needed
- [ ] Network failure on save: WhatsApp does not open and the cart is kept with a retry message
- [ ] Send tapped twice within 10 seconds: one order, not two

**Status:** Done (rate limit is in-memory; checked by tests and build, cart not yet viewed in a browser)

---

### US-004 — Price lock handling
**As a** customer, **I want to** pay the price shown when I sent the message **so that** later increases do not affect me.

#### Acceptance Criteria
- [ ] Given an order saved at $46, when the source price rises, then the order total stays $46
- [ ] Given an order item goes out of stock, when marked by admin, then the order is flagged for refund or replacement
- [ ] Given the order viewed by admin, when opened, then the locked price, the date it was locked, and each item's code and source link are visible

#### Edge Cases
- [ ] Order with missing locked price: cannot exist; save is rejected
- [ ] Not admin: cannot change locked prices
- [ ] Network failure while flagging: no partial state
- [ ] Flag applied twice: one flag

**Status:** Done (rate limit is in-memory; checked by tests and build, cart not yet viewed in a browser)

---

### US-005 — Return policy shown to customers
**As a** customer, **I want to** read the return policy **so that** I know I can return within 10 days if I pay return shipping.

#### Acceptance Criteria
- [ ] Given a product page, cart and payment page, when viewed, then an Arabic line states 10-day returns with customer-paid return shipping
- [ ] Given the order WhatsApp message, when generated, then it includes a short policy reminder
- [ ] Given the policy days change in config, when pages reload, then the new number shows

#### Edge Cases
- [ ] Config value missing: default of 10 days is shown
- [ ] No login needed
- [ ] Page fails to load: policy text is part of the page, not a separate request
- [ ] Policy shown twice on one page: only one block appears

**Status:** Done (rate limit is in-memory; checked by tests and build, cart not yet viewed in a browser)

---

## Epic Checklist
- [ ] All stories marked complete
- [ ] Type check passing (per Phase 6 stack)
- [ ] Linter passing (per Phase 6 stack)
- [ ] Committed and pushed to GitHub
- [ ] Project CLAUDE.md updated with last completed epic
