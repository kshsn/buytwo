# Epic 003 — Storefront for Yemen

**Status:** Done (two stories partly: see story notes)
**Phase:** 7 — Build

---

## Goal
An Arabic-only, RTL, mobile-first storefront that feels familiar to Yemeni customers and works on slow data.

---

## Stories

### US-001 — Home and category browsing
**As a** customer in Yemen, **I want to** open the home page and reach Women or Kids in one tap **so that** I find items quickly.

#### Acceptance Criteria
- [ ] Given the home page, when opened, then "Women" and "Kids" are the two large entries and the layout is RTL
- [ ] Given a category page, when opened, then visible products show image, Arabic title and USD price, and hidden products are absent
- [ ] Given a mobile screen 360 px wide, when the page loads, then no horizontal scroll appears and tap targets are at least 44 px

#### Edge Cases
- [ ] Empty category: an Arabic "no items yet" message is shown
- [ ] Visitors need no login; no login prompt appears
- [ ] Network failure while loading: an Arabic retry message is shown
- [ ] Double tap on a category: opens once

**Status:** [x] Done (checked on real Amazon data)

---

### US-002 — Product page with size guide
**As a** customer, **I want to** see product details and a size guide **so that** I choose the right size.

#### Acceptance Criteria
- [ ] Given a product page, when opened, then images, Arabic title, item code, sizes, USD price (no EGP, SAR or YER) and size guide are shown
- [ ] Given a hidden or removed product URL, when opened, then an Arabic "not available" page is shown
- [ ] Given a page load on a throttled 3G profile, when images load, then the first view shows the main image under 5 seconds

#### Edge Cases
- [ ] Product with no sizes: add-to-cart is allowed as a single size
- [ ] No login needed to view
- [ ] Image fails to load: placeholder shown, page usable
- [ ] Add-to-cart tapped twice quickly: quantity increases once per deliberate tap, no duplicate lines

**Status:** [~] Built and checked on real data; the add-to-cart button comes with epic 004; the 3G timing (under 5 seconds) is not measured yet

---

### US-003 — Kids age and size filter
**As a** parent, **I want to** filter kids' items by age from 0-3 months to 14 years **so that** I only see items that fit.

#### Acceptance Criteria
- [ ] Given the kids category, when "2-3 years" is chosen, then only products with that size are listed
- [ ] Given several ranges chosen, when applied, then products matching any are shown
- [ ] Given a filter, when the page is shared by URL, then the filter is kept

#### Edge Cases
- [ ] No matches: Arabic empty-result message with a "clear filter" button
- [ ] No login needed
- [ ] Network failure when filtering: previous list stays and an error shows
- [ ] Same filter tapped twice: toggles off, no duplicate request error

**Status:** [~] Built and checked; the filter matches sizes stored as age ids, but imported products have no sizes yet, so no kids item appears under an age filter until sizes are imported

---

### US-004 — City picker, how-ordering-works strip and delivery promise
**As a** customer, **I want to** pick my city and see how ordering works **so that** I trust the process.

#### Acceptance Criteria
- [ ] Given the city picker, when opened, then it lists Sanaa, Aden, Taiz, Ibb, Hodeidah, Mukalla and "Other"
- [ ] Given a city is chosen, when the page reloads in the same browser, then the city is remembered
- [ ] Given any page, when viewed, then the "how ordering works" strip (choose, WhatsApp, send slip, we verify, we ship within a week) appears

#### Edge Cases
- [ ] No city chosen: ordering later asks for one (see epic 004)
- [ ] No login needed
- [ ] Storage blocked in the browser: picker still works for the session
- [ ] Same city chosen twice: no change

**Status:** [x] Done (checked on real Amazon data)

---

### US-005 — Payment page
**As a** customer, **I want to** see where to send money **so that** I can pay and send my slip.

#### Acceptance Criteria
- [ ] Given the payment page, when opened, then the cash wallet number from config is shown with an Arabic instruction to send the slip on WhatsApp
- [ ] Given a QR code is set in config, when the page opens, then it is displayed; otherwise the section is hidden
- [ ] Given the repo, when inspected, then the wallet number is not in public source

#### Edge Cases
- [ ] Wallet number missing in config: page shows a contact-us-on-WhatsApp message, not a blank number
- [ ] No login needed
- [ ] QR image fails to load: number remains visible
- [ ] Copy-number tapped twice: works both times

**Status:** [x] Done (checked on real Amazon data)

---

### US-006 — Seasonal banners
**As an** admin, **I want to** show Ramadan, Eid and back-to-school banners **so that** the store matches the season.

#### Acceptance Criteria
- [ ] Given a banner with start and end dates in config, when today is in range, then it appears on the home page
- [ ] Given today is outside the range, when the home page loads, then it is not shown
- [ ] Given a banner, when displayed, then it has Arabic text and no national flag or official emblem

#### Edge Cases
- [ ] No banner configured: home page shows no empty gap
- [ ] Visitors need no login; editing is config/admin only
- [ ] Banner image fails to load: page layout unaffected
- [ ] Two overlapping banners: the one with the later start date shows

**Status:** [x] Done (checked on real Amazon data)

---

### US-007 — Visual style, Yemeni tone and floating WhatsApp button
**As a** customer, **I want to** a warm, familiar look and a WhatsApp button on every page **so that** I can ask for help any time.

#### Acceptance Criteria
- [ ] Given any page, when viewed, then a floating WhatsApp button opens click-to-chat to the configured number with a pre-filled Arabic greeting
- [ ] Given the text in buttons and messages, when reviewed, then it is clear Arabic with a Yemeni tone and no Egyptian slang
- [ ] Given the theme, when reviewed, then it matches the confirmed Phase 5 design (red header, category strip, delivery bar, red main colour, light grey background, white cards), with no national flag

#### Edge Cases
- [ ] WhatsApp number missing in config: button hidden and error logged
- [ ] No login needed
- [ ] WhatsApp not installed: the link falls back to the web WhatsApp page
- [ ] Button tapped twice: opens one chat window

**Status:** [x] Done (checked on real Amazon data)

---

### US-008 — Product search
**As a** customer, **I want to** search products by Arabic words **so that** I find an item without browsing categories.

#### Acceptance Criteria
- [ ] Given the search box on any page, when an Arabic word is submitted, then visible products whose title matches are listed with image, title and USD price
- [ ] Given a hidden product that matches, when searching, then it is not listed
- [ ] Given a search with no matches, when submitted, then an Arabic "no results" message with category links is shown

#### Edge Cases
- [ ] Empty search: nothing is searched and the box is highlighted
- [ ] No login needed
- [ ] Network failure: an Arabic retry message is shown
- [ ] Search submitted twice quickly: one result list, no duplicate rows

**Status:** [x] Done (checked on real Amazon data)

---

## Epic Checklist
- [ ] All stories marked complete
- [ ] Type check passing (per Phase 6 stack)
- [ ] Linter passing (per Phase 6 stack)
- [ ] Committed and pushed to GitHub
- [ ] Project CLAUDE.md updated with last completed epic
