import { describe, expect, it } from "vitest";
import { checkUptime } from "./uptime";

const up = async () => ({ ok: true, status: 200 });
const down = async () => ({ ok: false, status: 503 });
const boom = async () => { throw new Error("timeout"); };

function spy() {
  const sent: string[] = [];
  return { sent, alert: async (s: string) => { sent.push(s); } };
}

describe("checkUptime", () => {
  it("stays quiet while the site is up", async () => {
    const s = spy();
    expect(await checkUptime("https://x", { down: false }, s.alert, up)).toEqual({ down: false });
    expect(s.sent).toEqual([]);
  });
  it("alerts when the site goes down", async () => {
    const s = spy();
    await checkUptime("https://x", { down: false }, s.alert, down);
    expect(s.sent).toEqual(["Site is down"]);
  });
  it("alerts once, not on every failed check", async () => {
    const s = spy();
    await checkUptime("https://x", { down: true }, s.alert, boom);
    expect(s.sent).toEqual([]);
  });
  it("tells the owner when it recovers", async () => {
    const s = spy();
    expect(await checkUptime("https://x", { down: true }, s.alert, up)).toEqual({ down: false });
    expect(s.sent).toEqual(["Site is back up"]);
  });
});
