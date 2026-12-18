# Deployment — Server Config (buytwo shop)

## VPS Details
| Field | Value |
|---|---|
| Host | 89.116.236.22 (shared with other apps, including the separate `buytwo-ops`) |
| User | root (key `~/.ssh/buytwo_vps` on the owner's PC) |
| App Path | /var/www/buytwo |
| PM2 processes | `buytwo-shop-web` (127.0.0.1:3130), `buytwo-shop-worker` |
| Database | PostgreSQL 13 on the same server: database and user `buytwo_shop` (not `buytwo_prod`, which belongs to buytwo-ops) |
| Production URL | none yet. The shop listens on 127.0.0.1 only; reach it with `ssh -L 3130:127.0.0.1:3130 root@89.116.236.22` then http://localhost:3130 |
| Node | 20 |

## Deploy
`/var/www/buytwo/scripts/deploy.sh` (pull master, npm ci, prisma generate, migrate deploy, build, pm2 reload, health check).
CI runs it over SSH on every push to master once the GitHub secrets exist.

## Settings (keys only; values live in /var/www/buytwo/.env, mode 600, never in the repo)
DATABASE_URL, SESSION_SECRET, IMAGE_DIR, WALLET_NUMBER, WHATSAPP_NUMBER, ALERT_EMAIL_TO, SMTP_URL,
ENABLED_SOURCES, BACKUP_DIR, BACKUP_REMOTE, SITE_URL, DB_POOL_MAX.

## Not done yet
- Domain, nginx server block, HTTPS certificate (the secure admin cookie needs HTTPS or a tunnel to localhost).
- Serving imported images: `/images/*` must be served by nginx from IMAGE_DIR.
- Worker needs Chromium for the Amazon importer.
- GitHub secrets DEPLOY_HOST, DEPLOY_USER, DEPLOY_KEY, DEPLOY_KNOWN_HOSTS.
- Backups use the Hostinger backup plan; the in-app off-server copy is off (BACKUP_REMOTE empty).
