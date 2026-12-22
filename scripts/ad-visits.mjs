// Counts visitors that came from paid ads, per campaign / ad set / ad, from the nginx access log.
// Usage on the server:  node scripts/ad-visits.mjs /var/log/nginx/access.log [YYYY-MM-DD ...]
// Prints only totals: no addresses are printed or stored.
import { createReadStream } from "node:fs";
import { createInterface } from "node:readline";

const [file, ...days] = process.argv.slice(2);
if (!file) {
  console.error("usage: node scripts/ad-visits.mjs <access.log> [YYYY-MM-DD ...]");
  process.exit(1);
}
const MONTHS = { Jan: "01", Feb: "02", Mar: "03", Apr: "04", May: "05", Jun: "06", Jul: "07", Aug: "08", Sep: "09", Oct: "10", Nov: "11", Dec: "12" };
const LINE = /^(\S+) \S+ \S+ \[(\d\d)\/(\w{3})\/(\d{4}):[^\]]+\] "GET (\S+) [^"]*" (\d{3}) \S+ "[^"]*" "([^"]*)"/;
const BOT = /bot|crawl|spider|facebookexternalhit|meta-external|curl|python|headless|monitor|uptime/i;
const ASSET = /^\/(_next|images|favicon|robots|sitemap|api\/)|\.(js|css|png|jpe?g|webp|ico|svg|woff2?|map)$/;

const groups = new Map(); // key -> { visitors:Set, pageViews:number }
const rl = createInterface({ input: createReadStream(file) });
for await (const line of rl) {
  const m = LINE.exec(line);
  if (!m) continue;
  const [, ip, dd, mon, yyyy, target, status, ua] = m;
  if (days.length && !days.includes(`${yyyy}-${MONTHS[mon]}-${dd}`)) continue;
  if (status[0] !== "2" || BOT.test(ua)) continue;
  const q = new URLSearchParams(target.split("?")[1] ?? "");
  if (q.get("utm_source") !== "fb" || ASSET.test(target.split("?")[0])) continue;
  const key = `campaign ${q.get("utm_id") ?? "?"} | ad set ${q.get("utm_term") ?? "?"} | ad ${q.get("utm_content") ?? "?"}`;
  const g = groups.get(key) ?? { visitors: new Set(), pageViews: 0 };
  g.visitors.add(ip);
  g.pageViews += 1;
  groups.set(key, g);
}
if (groups.size === 0) console.log("no ad visits found");
for (const [key, g] of [...groups].sort((a, b) => b[1].visitors.size - a[1].visitors.size)) {
  console.log(`${key}: ${g.visitors.size} visitors, ${g.pageViews} landing page loads`);
}
