import { PgBoss } from "pg-boss";
import { loadConfig } from "@/lib/config";
import { parseKeywords } from "@/lib/filters";
import { withBrowserFetcher } from "@/importers/browser";
import { makeNoonImporter } from "@/importers/noon";
import { makeEmailAlert } from "@/server/alerts";
import { getDb } from "@/server/db";
import { storeImage } from "@/server/images";
import { makeHttpRateProvider } from "@/server/rates";
import { runMorningRefresh } from "@/server/refresh";

const QUEUE = "morning-refresh";

async function main() {
  const cfg = loadConfig();
  const alert = makeEmailAlert(cfg);
  const boss = new PgBoss(cfg.DATABASE_URL);
  boss.on("error", (e) => console.error("pg-boss error", e));
  await boss.start();
  await boss.createQueue(QUEUE);
  await boss.schedule(QUEUE, cfg.REFRESH_CRON, null, { tz: "Africa/Cairo" });

  await boss.work(QUEUE, async () => {
    await withBrowserFetcher(async (getHtml) => {
      const result = await runMorningRefresh(getDb(), {
        provider: makeHttpRateProvider(),
        importers: [makeNoonImporter(getHtml)],
        alert,
        storeImage: (u) => storeImage(u, cfg.IMAGE_DIR),
        blocked: parseKeywords(cfg.BLOCKED_KEYWORDS),
      });
      console.info("morning refresh finished", JSON.stringify(result));
    });
  });
  console.info(`worker ready, refresh at "${cfg.REFRESH_CRON}" Cairo time`);
}

main().catch((e) => {
  console.error("worker failed to start", e);
  process.exit(1);
});
