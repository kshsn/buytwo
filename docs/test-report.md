# Phase 8 test report

Run on 2026-12-18 against the merged `master` plus the e2e suite.

| Layer | What | Result |
|---|---|---|
| Unit and service tests (Vitest, in-memory Postgres) | pricing, filters, importers, storefront queries, cart, orders, admin, status panel, backup, uptime | 134 / 134 pass |
| End-to-end (Playwright, real production build, in-memory Postgres over a socket) | 12 tests, see below | 12 / 12 pass |
| Type check, lint, production build | whole project | clean |

## End-to-end tests
- Flow 1: browse, open a product, add to cart, send the order. Saved total is $46.00 ($36 + $10), the customer lands on WhatsApp.
- Flow 2: two items (one needs a size). Saved total is $58.00 (2 x $24 + $10 once). The cart refuses to send without name, phone and city.
- Flow 3: wrong admin password refused; admin area redirects to login; admin logs in, moves an order new -> slip received -> verified -> bought -> shipped (cannot skip a step) and records a return.
- API guards: admin and bulk-hide endpoints return 401 without a session; an invalid order returns 400; an unknown product page says it is not available.
- With a session: 5 wrong passwords give 429; bulk hide hides once and a repeat changes nothing; a hidden product is gone from the shop and its order is refused (409); unhiding brings it back.

## Not covered yet
- Real Postgres (tests use PGlite, the same SQL) and the real Amazon/Noon importers in CI.
- Real `pg_dump`, `scp` and the restore test.
- Phone-size layout of cart and admin pages, and load time on a slow network.
- Real WhatsApp opening on a phone.
- Kids age filter on imported products (needs sizes imported).
