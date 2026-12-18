# Epic 001 — Foundation and Catalog

**Status:** Not started
**Phase:** 7 — Build

---

## Goal
A deployed, repeatable project skeleton holding a product catalog with price history, admin hide/unhide, and product images on our own storage.

---

## Stories

### US-001 — Project setup and deploy pipeline
**As a** developer, **I want to** have a repo, environments and an automated deploy to the Hostinger VPS **so that** every change reaches the server the same way.

#### Acceptance Criteria
- [ ] Given a merge to the main branch, when the pipeline runs, then the build is deployed to the VPS and a health URL returns HTTP 200
- [ ] Given a failing build or test, when the pipeline runs, then nothing is deployed and the failure is shown in the pipeline log
- [ ] Given the public repo, when searched, then no secrets (wallet number, keys, passwords) exist; they load only from server config

#### Edge Cases
- [ ] Missing required config value: the app refuses to start and names the missing key
- [ ] Unauthenticated access to the deploy mechanism: rejected, no deploy occurs
- [ ] Network failure mid-deploy: previous version stays live (rollback) and the failure is logged
- [ ] Two deploys triggered at once: the second waits or is rejected; no half-deployed state

**Status:** [ ] Pending

---

### US-002 — Product data model with price history
**As a** the system, **I want to** store products, variants (size/age), source link, EGP price and stock **so that** importers and the storefront share one catalog.

#### Acceptance Criteria
- [ ] Given a product is saved, when read back, then it has source, source ID, title, category, images, sizes, EGP price, stock and visibility
- [ ] Given a product's EGP price changes, when saved, then a price-history row with old price, new price and timestamp is written
- [ ] Given the same source and source ID is saved twice, when stored, then one product exists (updated, not duplicated)

#### Edge Cases
- [ ] Null or empty title/price: the save is rejected with a reason and nothing is stored
- [ ] Unauthenticated write attempt to the catalog: rejected
- [ ] Database unavailable during save: error returned, no partial product or history row
- [ ] Duplicate submission of identical data: no new history row is created

**Status:** [ ] Pending

---

### US-003 — Admin hide and unhide a product
**As an** admin, **I want to** hide or unhide a product **so that** unsuitable items disappear from the store at once.

#### Acceptance Criteria
- [ ] Given a visible product, when the admin hides it, then it is absent from category lists, search and its product URL shows "not available"
- [ ] Given a hidden product, when the admin unhides it, then it appears in lists again
- [ ] Given a hidden product, when an importer updates it, then it stays hidden

#### Edge Cases
- [ ] Unknown or empty product ID: error shown, no change
- [ ] Not logged in as admin: action rejected with 401/403 and nothing changes
- [ ] Network failure on the request: UI shows the error and the product keeps its previous state
- [ ] Hide clicked twice: second call is harmless and the state remains hidden

**Status:** [ ] Pending

---

### US-004 — Product images stored on our own storage
**As a** customer, **I want to** see product images served from buytwo **so that** pages load reliably on slow data.

#### Acceptance Criteria
- [ ] Given an imported product with source image URLs, when the import runs, then each image is copied to our storage and the product points to the copy
- [ ] Given a product page, when loaded, then no image request goes to the source shop domain
- [ ] Given an image copied before, when the same product is re-imported, then it is not downloaded again

#### Edge Cases
- [ ] Source image URL empty or returns 404: the product is flagged as missing an image and the filter in epic 002 applies
- [ ] Unauthenticated request to upload/write to storage: rejected
- [ ] Download interrupted: no partial file is saved; retried on the next run
- [ ] Same image submitted twice in parallel: one stored file

**Status:** [ ] Pending

---

## Epic Checklist
- [ ] All stories marked complete
- [ ] Type check passing (per Phase 6 stack)
- [ ] Linter passing (per Phase 6 stack)
- [ ] Committed and pushed to GitHub
- [ ] Project CLAUDE.md updated with last completed epic
