# Epic 002 — Importers and Pricing

**Status:** In progress (Amazon US-002 and US-007 are post-launch)
**Phase:** 7 — Build

---

## Goal
Women's and kids' categories flow automatically from Noon Egypt and Amazon Egypt into the catalog with Arabic titles, correct USD prices and a daily morning refresh.

---

## Stories

### US-001 — Noon Egypt importer (first)
**As an** admin, **I want to** import women's and kids' categories from Noon Egypt automatically **so that** the store has thousands of items without manual entry.

#### Acceptance Criteria
- [ ] Given the configured Noon categories, when the importer runs, then products are created with title, images, sizes, EGP price and stock
- [ ] Given an imported product passes filters, when saved, then it is live with no approval step
- [ ] Given the importer runs twice, when finished, then there are no duplicate products

#### Edge Cases
- [ ] Source returns an empty list: no products are deleted or changed and an alert is raised
- [ ] Unauthenticated trigger of the importer by a visitor: rejected (only schedule or admin)
- [ ] Network failure mid-run: last good data stays and the run is logged as failed
- [ ] Run started while another is running: the second is skipped

**Status:** [~] Partly done: parser and importer built and tested on real card HTML; sizes and exact stock are not on listing cards (needs product-page fetch), live run blocked: Noon resets connections from automated browsers (tested 2026-12-18 with Playwright Chromium and curl)

---

### US-002 — Amazon Egypt importer (now the launch source, because Noon blocks automation)
**As an** admin, **I want to** import women's and kids' categories from Amazon Egypt **so that** the range grows beyond Noon.

#### Acceptance Criteria
- [ ] Given the configured Amazon categories, when the importer runs, then products are saved in the same model as Noon items
- [ ] Given Amazon blocks requests, when the importer fails, then Noon data is unaffected and an admin alert is sent
- [ ] Given a product exists in both sources, when imported, then both are kept as separate products by source ID

#### Edge Cases
- [ ] Item with null or empty price: skipped and counted in the run summary
- [ ] Unauthenticated trigger: rejected
- [ ] Network failure or CAPTCHA page: run aborts, last good data kept
- [ ] Re-import of the same page: no duplicates

**Status:** [x] Done (live run 2026-12-18: 20 of 20 items parsed with code, Arabic title and price; sizes and exact stock are not on listing pages)

---

### US-003 — Automatic filters and Arabic source titles
**As an** admin, **I want to** have unsuitable items filtered and titles taken from the shop's Arabic page **so that** auto-published items are fit to sell.

#### Acceptance Criteria
- [ ] Given an item with no price, no image or a blocked keyword (list in config), when imported, then it is not published and the reason is logged
- [ ] Given a source product, when imported, then the title comes from the shop's Arabic page and is stored unchanged (no translation step)
- [ ] Given the blocked keyword list changes in config, when the next import runs, then the new list is used

#### Edge Cases
- [ ] Empty title: item rejected
- [ ] Unauthenticated edit of the keyword list: not possible outside server config
- [ ] No Arabic title on the source page: item is saved hidden, not published with an English title
- [ ] Same item filtered repeatedly: logged once per run

**Status:** [x] Done

---

### US-004 — Pricing engine
**As a** customer, **I want to** see the correct USD price **so that** what I pay matches buytwo's rules.

#### Acceptance Criteria
- [ ] Given 1,000 EGP and a rate giving $20, when one item is priced, then the item price is $36 (EGP / rate x 1.8) and $10 is added once at order level, total $46
- [ ] Given a cart of 2+ items, when priced, then each item uses x 1.2 and $10 is added once: two such items total $58
- [ ] Given the margins, threshold or $10 fee change in config, when pricing runs, then new values apply with no code change

#### Edge Cases
- [ ] Null or zero EGP price or rate: price not calculated, item hidden
- [ ] Unauthenticated change to rules: rejected (config only)
- [ ] Rate service down: the last stored rate is used
- [ ] Same price recomputed twice: identical result

**Status:** [x] Done

---

### US-005 — Morning refresh job with rate check
**As an** admin, **I want to** have rate, prices and stock refreshed every morning **so that** prices stay correct.

#### Acceptance Criteria
- [ ] Given the schedule (default 06:00 Cairo, configurable), when it fires, then today's EGP-to-USD rate is fetched first and stored with its date, then prices and stock are refreshed
- [ ] Given a product no longer exists at the source, when the refresh runs, then it is hidden
- [ ] Given about 500 products from one source, when the refresh runs, then it finishes within 1 hour
- [ ] Given the rate fetch fails, when the job runs, then yesterday's rate is kept and the admin gets an alert

#### Edge Cases
- [ ] Rate response empty or non-numeric: treated as failure, previous rate kept
- [ ] Unauthenticated manual trigger: rejected
- [ ] Network failure during refresh: last good data kept and alert sent
- [ ] Job fires twice for the same day: second run does not duplicate history

**Status:** [x] Done

---

### US-006 — Importer failure alerts and last-good-data
**As an** admin, **I want to** be alerted when an importer fails **so that** I can act the same day.

#### Acceptance Criteria
- [ ] Given an importer run fails, when it ends, then an email alert with source name and error is sent to the owner within 5 minutes
- [ ] Given a failed run, when the store is viewed, then products from the last good run are still shown
- [ ] Given 3 consecutive failures, when detected, then the alert is marked as repeated

#### Edge Cases
- [ ] Empty error message: a generic failure text is sent
- [ ] Unauthenticated access to run logs: rejected
- [ ] Alert channel unavailable: failure is still stored and shown on the admin health page
- [ ] Same failure repeated within a run: one alert

**Status:** [x] Done

---

### US-007 — Additional source importers (POST-LAUNCH)
**As an** admin, **I want to** add importers for Jumia, Dress Code, Defacto, American Eagle, Brantu, Style Treasure, Mitcha and Merchant, one each, **so that** the range grows after launch.

#### Acceptance Criteria
- [ ] Given a new source importer, when it runs, then it uses the shared product model, filters, pricing and alerts
- [ ] Given one importer breaks, when it fails, then other sources keep working
- [ ] Given an app-first source (Mitcha, Merchant), when no import is possible, then a manual-entry path exists

#### Edge Cases
- [ ] Empty source category: no change, alert raised
- [ ] Unauthenticated trigger: rejected
- [ ] Network failure: last good data kept
- [ ] Duplicate manual entry of the same item: one product

**Status:** [ ] Pending

---

## Epic Checklist
- [ ] All stories marked complete (US-007 is post-launch)
- [ ] Type check passing (per Phase 6 stack)
- [ ] Linter passing (per Phase 6 stack)
- [ ] Committed and pushed to GitHub
- [ ] Project CLAUDE.md updated with last completed epic
