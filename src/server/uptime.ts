import type { Alert } from "./alerts";

export type UptimeState = { down: boolean };

// One check, run every 5 minutes. Alerts once when the site goes down and
// once when it is back, not on every failed check.
export async function checkUptime(
  url: string,
  state: UptimeState,
  alert: Alert,
  fetcher: (url: string, signal: AbortSignal) => Promise<{ ok: boolean; status: number }> = (u, signal) => fetch(u, { signal }),
): Promise<UptimeState> {
  let ok = false;
  let detail = "";
  try {
    const res = await fetcher(url, AbortSignal.timeout(10_000));
    ok = res.ok;
    detail = `status ${res.status}`;
  } catch (e) {
    detail = e instanceof Error ? e.message : "no answer";
  }
  if (!ok && !state.down) await alert("Site is down", `${url}: ${detail}`).catch(() => undefined);
  if (ok && state.down) await alert("Site is back up", url).catch(() => undefined);
  return { down: !ok };
}
