import { describe, expect, it } from "vitest";
import { runBackup, type BackupDeps } from "./backup";

function deps(over: Partial<BackupDeps> = {}) {
  const calls = { alerts: [] as string[], copied: [] as string[], removed: [] as string[] };
  const files = Array.from({ length: 7 }, (_, i) => `buytwo-2026-12-0${i + 1}.dump`);
  const d: BackupDeps = {
    now: () => new Date("2026-12-18T03:00:00Z"),
    acquireLock: async () => true,
    releaseLock: async () => {},
    dump: async () => 1000,
    copyOff: async (f) => {
      calls.copied.push(f);
    },
    list: async () => [...files, "buytwo-2026-12-18T03-00-00-000Z.dump"],
    remove: async (f) => {
      calls.removed.push(f);
    },
    alert: async (s) => {
      calls.alerts.push(s);
    },
    keep: 7,
    ...over,
  };
  return { d, calls };
}

describe("runBackup", () => {
  it("copies the dump off the server and removes the oldest beyond 7", async () => {
    const { d, calls } = deps();
    const r = await runBackup(d);
    expect(r.status === "ok" && r.removed).toEqual(["buytwo-2026-12-01.dump"]);
    expect(calls.copied).toHaveLength(1);
  });
  it("skips when another backup is running", async () => {
    const { d } = deps({ acquireLock: async () => false });
    expect(await runBackup(d)).toEqual({ status: "skipped" });
  });
  it("alerts and keeps old copies when the file is empty", async () => {
    const { d, calls } = deps({ dump: async () => 0 });
    expect((await runBackup(d)).status).toBe("failed");
    expect(calls.alerts).toEqual(["Backup failed"]);
    expect(calls.removed).toEqual([]);
  });
  it("retries the copy and succeeds", async () => {
    let n = 0;
    const { d } = deps({ copyOff: async () => { if (++n < 3) throw new Error("net"); } });
    expect((await runBackup(d)).status).toBe("ok");
  });
  it("alerts when the copy keeps failing and deletes nothing", async () => {
    const { d, calls } = deps({ copyOff: async () => { throw new Error("net"); } });
    expect((await runBackup(d)).status).toBe("failed");
    expect(calls.alerts).toHaveLength(1);
    expect(calls.removed).toEqual([]);
  });
  it("never keeps fewer than 7 copies even if asked", async () => {
    const { d, calls } = deps({ keep: 2 });
    await runBackup(d);
    expect(calls.removed).toHaveLength(1);
  });
  it("releases the lock after a failure", async () => {
    let released = 0;
    const { d } = deps({ dump: async () => { throw new Error("x"); }, releaseLock: async () => { released++; } });
    await runBackup(d);
    expect(released).toBe(1);
  });
});
