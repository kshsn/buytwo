import { PgBoss } from "pg-boss";
import { loadConfig } from "@/lib/config";
import { parseKeywords } from "@/lib/filters";
import { withBrowserFetcher } from "@/importers/browser";
import { makeAmazonImporter } from "@/importers/amazon";
import { makeNoonImporter } from "@/importers/noon";
import { makeEmailAlert } from "@/server/alerts";
import { getDb } from "@/server/db";
import { storeImage } from "@/server/images";
import { makeHttpRateProvider } from "@/server/rates";
import { runMorningRefresh } from "@/server/refresh";
import { checkUptime, type UptimeState } from "@/server/uptime";
import { backupNow } from "./backup-job";

const QUEUE = "morning-refresh";

async function main() {
  const cfg = loadConfig();
  const alert = makeEmailAlert(cfg);
  const enabled = cfg.ENABLED_SOURCES.split(",").map((x) => x.trim());
  const boss = new PgBoss(cfg.DATABASE_URL);
  boss.on("error", (e) => console.error("pg-boss error", e));
  await boss.start();
  await boss.createQueue(QUEUE);
  await boss.schedule(QUEUE, cfg.REFRESH_CRON, null, { tz: "Africa/Cairo" });

  await boss.work(QUEUE, async () => {
    await withBrowserFetcher(async (getHtml) => {
      const result = await runMorningRefresh(getDb(), {
        provider: makeHttpRateProvider(),
        importers: [
          ...(enabled.includes("amazon") ? [makeAmazonImporter(getHtml)] : []),
          ...(enabled.includes("noon") ? [makeNoonImporter(getHtml)] : []),
        ],
        alert,
        storeImage: (u) => storeImage(u, cfg.IMAGE_DIR),
        blocked: parseKeywords(cfg.BLOCKED_KEYWORDS),
      });
      console.info("morning refresh finished", JSON.stringify(result));
    });
  });
  // daily database backup, copied off the VPS
  await boss.createQueue("backup");
  await boss.schedule("backup", "0 3 * * *", null, { tz: "Africa/Cairo" });
  await boss.work("backup", async () => {
    console.info("backup finished", JSON.stringify(await backupNow(cfg, alert)));
  });

  // uptime check every 5 minutes (a second machine should also watch this one)
  if (cfg.SITE_URL) {
    let state: UptimeState = { down: false };
    setInterval(() => {
      checkUptime(cfg.SITE_URL!, state, alert).then((s) => (state = s), (e) => console.error("uptime check failed", e));
    }, 5 * 60_000).unref();
  }
  console.info(`worker ready, refresh at "${cfg.REFRESH_CRON}" Cairo time`);
}

main().catch((e) => {
  console.error("worker failed to start", e);
  process.exit(1);
});
