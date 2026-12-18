import { execFile } from "node:child_process";
import { chmod, mkdir, open, readdir, rm, stat } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import type { Config } from "@/lib/config";
import type { Alert } from "@/server/alerts";
import { runBackup } from "@/server/backup";

const run = promisify(execFile);

// Real dependencies for the daily backup: pg_dump, scp to the second server, a lock file.
export function backupNow(cfg: Config, alert: Alert) {
  const dir = path.resolve(cfg.BACKUP_DIR);
  const lock = path.join(dir, ".lock");
  return runBackup({
    now: () => new Date(),
    keep: cfg.BACKUP_KEEP,
    alert,
    acquireLock: async () => {
      await mkdir(dir, { recursive: true, mode: 0o700 });
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const h = await open(lock, "wx", 0o600);
          await h.close();
          return true;
        } catch (e) {
          if ((e as NodeJS.ErrnoException).code !== "EEXIST") throw e; // real problem: fail loudly (alert)
          // a lock older than 6 hours is left over from a killed run: reclaim it
          const age = Date.now() - (await stat(lock).catch(() => ({ mtimeMs: Date.now() }))).mtimeMs;
          if (age < 6 * 3_600_000) return false;
          await rm(lock, { force: true });
        }
      }
      return false;
    },
    releaseLock: () => rm(lock, { force: true }),
    dump: async (file) => {
      const out = path.join(dir, file);
      // connection details go by environment, so no password shows in the process list or in errors
      const u = new URL(cfg.DATABASE_URL);
      const env = {
        ...process.env,
        PGHOST: u.hostname, PGPORT: u.port || "5432", PGUSER: decodeURIComponent(u.username),
        PGPASSWORD: decodeURIComponent(u.password), PGDATABASE: u.pathname.slice(1),
      };
      try {
        await run("pg_dump", ["--format=custom", `--file=${out}`], { env });
      } catch (e) {
        const stderr = (e as { stderr?: string }).stderr ?? "";
        throw new Error(`pg_dump failed: ${stderr.trim().slice(0, 300) || "no details"}`);
      }
      await chmod(out, 0o600);
      return (await stat(out)).size;
    },
    copyOff: async (file) => {
      if (!cfg.BACKUP_REMOTE) throw new Error("BACKUP_REMOTE is not set: no off-server copy");
      try {
        await run("scp", ["-o", "BatchMode=yes", "-o", "StrictHostKeyChecking=yes", "--", path.join(dir, file), cfg.BACKUP_REMOTE]);
      } catch (e) {
        throw new Error(`scp failed: ${((e as { stderr?: string }).stderr ?? "").trim().slice(0, 300) || "no details"}`);
      }
    },
    list: async () => (await readdir(dir)).filter((f) => f.startsWith("buytwo-") && f.endsWith(".dump")),
    remove: (f) => rm(path.join(dir, f), { force: true }),
  });
}
