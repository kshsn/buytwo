# Epic 005 — Admin and Operations

**Status:** Not started
**Phase:** 7 — Build

---

## Goal
A secure admin area to run orders from new to shipped, control the catalog and watch importer health, with backups, monitoring and secrets kept safe.

---

## Stories

### US-001 — Admin login
**As an** admin, **I want to** log in securely **so that** only I can see orders and manage products.

#### Acceptance Criteria
- [ ] Given valid credentials, when submitted, then the admin area opens
- [ ] Given wrong credentials 5 times in 10 minutes, when submitted again, then login is blocked for 15 minutes
- [ ] Given no session, when any admin URL or admin API is requested, then access is denied

#### Edge Cases
- [ ] Empty username or password: validation message, no attempt counted as success
- [ ] Expired session: redirected to login
- [ ] Network failure on submit: error shown, no session created
- [ ] Login form submitted twice: one session

**Status:** [x] Done (logic tested; pages built, not yet viewed in a browser)

---

### US-002 — Order list and search
**As an** admin, **I want to** list and search orders **so that** I can find any customer's order.

#### Acceptance Criteria
- [ ] Given saved orders, when the list opens, then they show newest first with number, date, city, total and status
- [ ] Given a search by order number or part of a city, when submitted, then only matching orders show
- [ ] Given an order opened, when viewed, then items, sizes, locked prices and the time it was locked are shown

#### Edge Cases
- [ ] Empty search: all orders listed
- [ ] Not logged in: access denied
- [ ] Network failure: error shown, list keeps previous data
- [ ] Search submitted twice: same result

**Status:** [x] Done (logic tested; pages built, not yet viewed in a browser)

---

### US-003 — Order statuses and payment verification
**As an** admin, **I want to** move orders new -> slip received -> verified -> bought -> shipped **so that** I only buy after money arrives.

#### Acceptance Criteria
- [ ] Given a new order, when the slip arrives on WhatsApp, then the admin sets "slip received"
- [ ] Given "slip received", when the admin confirms the money is in the wallet, then it can be set to "verified"; "bought" cannot be set before "verified"
- [ ] Given each status change, when saved, then the time and admin are recorded
- [ ] Given an order verified more than 6 days ago and not yet shipped, when the list opens, then it is marked "overdue" and can be filtered

#### Edge Cases
- [ ] Empty or unknown status value: rejected
- [ ] Not logged in: change rejected
- [ ] Network failure: status unchanged and error shown
- [ ] Same status set twice: no duplicate history entry

**Status:** [x] Done (logic tested; pages built, not yet viewed in a browser)

---

### US-004 — Rate and refresh status panel
**As an** admin, **I want to** see today's rate and the last refresh time **so that** I know prices are current.

#### Acceptance Criteria
- [ ] Given the dashboard, when opened, then it shows the current EGP-to-USD rate, its date and the last refresh time
- [ ] Given the rate is from yesterday because of a failed fetch, when shown, then a clear warning appears
- [ ] Given no refresh in over 26 hours, when shown, then the dashboard marks it as overdue

#### Edge Cases
- [ ] No rate stored yet: "no rate" is shown, not zero
- [ ] Not logged in: denied
- [ ] Network failure: error shown
- [ ] Panel reloaded repeatedly: no extra refresh runs

**Status:** [x] Done (logic tested; pages built, not yet viewed in a browser)

---

### US-005 — Bulk hide products
**As an** admin, **I want to** hide many products at once **so that** I can remove a bad batch quickly.

#### Acceptance Criteria
- [ ] Given selected products or a filter by source/category/keyword, when "hide" is confirmed, then all selected become hidden
- [ ] Given a bulk hide, when done, then the count of hidden items is shown
- [ ] Given hidden items, when "unhide" is used on them, then they return

#### Edge Cases
- [ ] No items selected: button disabled
- [ ] Not logged in: rejected
- [ ] Network failure midway: result is all or nothing and an error shows
- [ ] Bulk hide submitted twice: second changes nothing

**Status:** [x] Done (logic tested; pages built, not yet viewed in a browser)

---

### US-006 — Importer health and alerts view
**As an** admin, **I want to** see each importer's last run and errors **so that** I can fix breakages.

#### Acceptance Criteria
- [ ] Given the health page, when opened, then each source shows last run time, result, items imported and errors
- [ ] Given a failed run, when viewed, then the error message and the date are listed
- [ ] Given a source silent for over 26 hours, when viewed, then it is marked stale

#### Edge Cases
- [ ] Source never ran: "no runs yet"
- [ ] Not logged in: denied
- [ ] Network failure: error shown
- [ ] Page opened twice: read-only, no side effects

**Status:** [x] Done (logic tested; pages built, not yet viewed in a browser)

---

### US-007 — Backups, monitoring, security and secrets
**As an** owner, **I want to** have backups, uptime monitoring and hardened security **so that** orders are never lost and the site stays safe.

#### Acceptance Criteria
- [ ] Given the schedule, when it runs daily, then a database backup is copied off the VPS to a second server or the Hostinger backup plan (at least 7 daily copies kept) and a restore test is documented as passing
- [ ] Given the site goes down, when monitoring checks every 5 minutes, then the owner is alerted
- [ ] Given the repo and the public site, when inspected, then the wallet number and keys are only in server config, and the site uses HTTPS with security headers

#### Edge Cases
- [ ] Backup fails or is empty: alert is sent
- [ ] Unauthenticated request to backups or config: denied
- [ ] Network failure uploading a backup: retried and alerted if still failing
- [ ] Two backups at once: second skipped

**Status:** [~] Built and tested with fakes; headers checked live; real pg_dump, scp and the restore test have not run yet (need the VPS and a second server)

---

### US-008 — Create admin accounts
**As an** owner, **I want to** create admin accounts from the server **so that** only people I choose can log in.

#### Acceptance Criteria
- [ ] Given a server command with a username and password, when run, then an admin account is created with a hashed password
- [ ] Given an existing username, when the command runs again, then no duplicate is created and the owner is told
- [ ] Given the public site, when inspected, then no page or URL can create an admin account

#### Edge Cases
- [ ] Empty or too-short password: rejected with a reason
- [ ] Command run by someone without server access: not possible
- [ ] Database unavailable: no partial account is saved
- [ ] Command run twice at once: one account

**Status:** [x] Done (logic tested; pages built, not yet viewed in a browser)

---

### US-009 — Record a return request
**As an** admin, **I want to** record a return request on an order **so that** I can honour the 10-day return policy.

#### Acceptance Criteria
- [ ] Given a shipped order, when the admin records a return request, then the order shows "return requested" with the date
- [ ] Given more than 10 days since delivery, when a return is recorded, then the admin sees a warning that the policy period has passed
- [ ] Given a return request, when viewed, then it shows that the customer pays the return shipping

#### Edge Cases
- [ ] Order not yet shipped: return cannot be recorded
- [ ] Not logged in: rejected
- [ ] Network failure: no partial state
- [ ] Return recorded twice: one entry

**Status:** [x] Done (logic tested; pages built, not yet viewed in a browser)

---

## Epic Checklist
- [ ] All stories marked complete
- [ ] Type check passing (per Phase 6 stack)
- [ ] Linter passing (per Phase 6 stack)
- [ ] Committed and pushed to GitHub
- [ ] Project CLAUDE.md updated with last completed epic
