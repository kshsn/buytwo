import type { Alert } from "./alerts";

export type BackupDeps = {
  now: () => Date;
  acquireLock: () => Promise<boolean>; // false when another backup is running
  releaseLock: () => Promise<void>;
  dump: (file: string) => Promise<number>; // writes the dump, returns its size in bytes
  copyOff: (file: string) => Promise<void>; // to the second server or backup plan
  list: () => Promise<string[]>; // local backup files
  remove: (file: string) => Promise<void>;
  alert: Alert;
  keep: number;
  retries?: number;
};

export type BackupResult =
  | { status: "ok"; file: string; removed: string[] }
  | { status: "skipped" }
  | { status: "failed"; reason: string };

export const backupName = (d: Date) => `buytwo-${d.toISOString().replace(/[:.]/g, "-")}.dump`;

// Daily database backup: dump, refuse an empty file, copy it off the VPS (retried),
// keep the newest `keep` local copies (never fewer than 7). Any failure sends an alert.
export async function runBackup(d: BackupDeps): Promise<BackupResult> {
  if (!(await d.acquireLock())) return { status: "skipped" };
  const file = backupName(d.now());
  try {
    const size = await d.dump(file);
    if (!(size > 0)) throw new Error("the backup file is empty");

    const tries = d.retries ?? 3;
    let last: unknown;
    let copied = false;
    for (let i = 0; i < tries && !copied; i++) {
      try {
        await d.copyOff(file);
        copied = true;
      } catch (e) {
        last = e;
      }
    }
    if (!copied) throw new Error(`copy off the server failed after ${tries} tries: ${last instanceof Error ? last.message : String(last)}`);

    const all = (await d.list()).sort();
    const excess = all.slice(0, Math.max(0, all.length - Math.max(7, d.keep)));
    for (const f of excess) await d.remove(f);
    return { status: "ok", file, removed: excess };
  } catch (e) {
    const reason = e instanceof Error ? e.message : String(e);
    try {
      await d.alert("Backup failed", reason);
    } catch {
      console.error("backup alert failed", reason);
    }
    return { status: "failed", reason };
  } finally {
    await d.releaseLock();
  }
}
