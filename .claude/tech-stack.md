# Tech Stack — buytwo (Phase 6 draft)

Versions checked on the npm registry on 2026-12-18.

## Framework & Language
| Piece | Choice | Version |
|-------|--------|---------|
| Web framework | Next.js (App Router, server components) | 16.5.3 |
| UI library | React | 19.3.1 |
| Language | TypeScript | 7.1.2 |
| Runtime | Node.js | 24 LTS (Next.js needs 20.9 or newer) |
| Validation | Zod | 4.6.7 |
| Logging | Pino | 10.4.0 |

Two processes from one codebase: the **web app** (storefront and admin) and a **worker** (importers, morning refresh, alerts).

## Database & ORM
| Piece | Choice | Version |
|-------|--------|---------|
| Database | PostgreSQL | 16 or newer |
| ORM | Prisma Client + Prisma CLI | 7.10.1 (stable; the 8.0 release is still a release candidate, so not used) |
| Job queue and scheduler | pg-boss (runs on the same Postgres, no Redis) | 12.42.2 |

Main tables: products, product_variants (sizes), price_history, fx_rates, import_runs, orders, order_items (locked prices), order_events (status history), admin_users, config.

## Importers
| Piece | Choice | Version |
|-------|--------|---------|
| Headless browser | Playwright (Chromium), for JavaScript-heavy pages | 1.66.0 |
| Images | sharp (resize and convert, stored on our own disk) | 0.35.6 |

- One importer module per source behind a shared interface (Noon first, then Amazon, then the others)
- Read the **Arabic version** of each source page, so titles come in Arabic and no machine translation is needed
- Exchange rate comes from a rate provider behind an interface; the provider is still to be chosen

## Styling
| Piece | Choice | Version |
|-------|--------|---------|
| CSS | Tailwind CSS (logical properties for RTL) | 4.3.5 |
| Font | Cairo via `next/font` | current |

Arabic only: `<html lang="ar" dir="rtl">`, no i18n library needed.

## Admin Access
| Piece | Choice | Version |
|-------|--------|---------|
| Sessions | iron-session (encrypted cookie) | 9.1.1 |
| Password hashing | argon2 | 0.45.3 |

A small number of admin accounts, no customer accounts at launch.

## Alerts, Backups and Delivery
| Piece | Choice | Version |
|-------|--------|---------|
| Email alerts (importer failure, stale rate, failed backup) | Nodemailer over SMTP | 10.6.7 |
| Database backup | Nightly `pg_dump`, copied off the VPS to a second server or the Hostinger backup plan, at least 7 daily copies | n/a |
| CI/CD | GitHub Actions: build, test, then deploy to the VPS on merge to main | n/a |

## Launch Scale
About 500 items from Noon at launch; a full refresh run should finish within 1 hour. Amazon and the other sources follow after launch.

## Testing Tools
| Piece | Choice | Version |
|-------|--------|---------|
| Unit and integration | Vitest | 5.1.2 |
| End-to-end (checkout, WhatsApp link, admin) | Playwright Test | 1.66.0 |
| Type check and lint | `tsc --noEmit`, ESLint | current |

Pricing rules (1.8, 1.2, $10, 2-item threshold) get unit tests with the worked examples from `plan-report.md` ($46 and $58).

## Deployment Platform
- Hostinger VPS (Linux): nginx as reverse proxy with HTTPS, PM2 running the web app and the worker, PostgreSQL on the same server
- Product images stored on disk and served by nginx
- Secrets (wallet number, WhatsApp number, session key, database URL) in environment variables, never in the public repo
- Nightly database backup, importer-failure and stale-rate alerts to the admin

## Reasoning
- **Next.js + Postgres + Prisma + Tailwind** is the global default for full-stack web, and it fits a content-heavy storefront that needs fast first load on slow mobile data (server rendering) plus an admin area in the same app.
- **pg-boss instead of Redis** keeps the VPS simple: one database for data and jobs, with the morning schedule and retries built in.
- **Separate worker** means a slow or blocked importer never slows the storefront.
- **Playwright** is needed because Noon and Amazon pages load content with JavaScript; it is also the most likely part to break, which is why each importer is isolated.
- **Prisma 7.10.1** rather than the newest tag, because the newest is a release candidate.
- **No payment gateway, no WhatsApp API:** payment is a wallet transfer verified by a person, and WhatsApp is a click-to-chat link, as agreed.

## Risks to this stack
- Importing thousands of items daily with a headless browser on one VPS may need a larger server or slower, spread-out runs
- Amazon may block the server's IP; a proxy could become necessary (extra cost, not budgeted)
