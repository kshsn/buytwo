# buytwo — CLAUDE.md

## Status
- **Current Phase:** 9 (Deploy: running privately; still needs domain + HTTPS, WhatsApp number, admin account, daily import source)
- **Last Completed Phase:** 8 (Testing: 134 unit + 12 e2e pass)
- **Last Completed Epic:** 005 (Admin and operations; US-007 awaits real-server checks)
- **Deployment Status:** DEPLOYED PRIVATELY on the VPS (127.0.0.1:3130, no domain or HTTPS). 498 Amazon products imported from the owner PC; the server cannot import (Amazon blocks it). Smoke test passed. Not PRODUCTION.

## Summary
Arabic-only (RTL) storefront selling products to customers in Yemen, sourced from Amazon Egypt and Noon Egypt. Customer picks an item, is redirected to WhatsApp, an agent requests the payment slip, we verify payment, then ship within a week.

## Session Start Checklist
1. Read this file
2. Read `.claude/requirements.md`
3. Ask: "Ready to continue Phase [N]?"

## Phase Progress
- [x] Phase 1 — Requirements
- [x] Phase 2 — Planning
- [x] Phase 3 — Plan Report
- [x] Phase 4 — Epics & Stories
- [x] Phase 5 — Design (in Claude, not Figma)
- [x] Phase 6 — Tech Stack
- [x] Phase 7 — Build
- [x] Phase 8 — Testing
- [ ] Phase 9 — Deploy
- [ ] Phase 10 — Report

## Tech Stack
*(Filled in during Phase 6)*

## GitHub Repo
- URL: https://github.com/kshsn/buytwo
- Default Branch: master

## Notes
- Commit one file at a time.
