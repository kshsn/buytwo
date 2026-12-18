# Backups, restore and monitoring

## What runs
- Worker job `backup`, daily 03:00 Cairo: `pg_dump` (custom format) into `BACKUP_DIR`, copied with `scp` to `BACKUP_REMOTE`
  (a second server). The newest 7 local copies are kept (`BACKUP_KEEP`, never below 7).
- An empty dump, a failed copy (3 tries) or a failed dump sends an email alert. Two backups at once: the second is skipped (lock file).
- Uptime: the worker checks `SITE_URL` every 5 minutes and emails when it goes down and when it is back.
  The worker runs on the same VPS, so also add a check from another machine (for example a free external monitor on `/api/health`).

## One-time setup (server)
1. `pg_dump` and `scp` installed; an SSH key for the backup user, with the second server's host key already in `known_hosts`.
2. Set `BACKUP_REMOTE`, `SITE_URL`, `ALERT_EMAIL_TO`, `SMTP_URL` in the server config (never in the repo).
3. The second server keeps at least 7 daily copies; prune there with a cron job (`find ... -mtime +7 -delete` keeps well over 7 only if backups run daily).

## Restore test (run once before launch, then monthly)
```
createdb buytwo_restore_test
pg_restore --no-owner --dbname buytwo_restore_test buytwo-YYYY-MM-DDT....dump
psql buytwo_restore_test -c "select count(*) from \"Order\"; select count(*) from \"Product\";"
dropdb buytwo_restore_test
```
Compare the counts with production. **Status: not run yet** (needs the VPS and a first backup); write the date and result here when done.
