import { createHmac, timingSafeEqual } from "node:crypto";

const GRAPH = "https://graph.facebook.com/v21.0";

export type CloudConfig = { token: string; phoneId: string };
export type FetchLike = (url: string, init: { method: string; headers: Record<string, string>; body: string }) => Promise<{ ok: boolean; status: number }>;

export type CloudSender = {
  sendText(to: string, text: string): Promise<boolean>;
  sendTemplate(to: string, name: string, params: string[]): Promise<boolean>;
};

// Sends through WhatsApp Cloud API. Never throws: a failed send returns false and the order flow goes on.
export function makeCloudSender(cfg: CloudConfig, fetcher: FetchLike = fetch as unknown as FetchLike): CloudSender {
  async function post(payload: Record<string, unknown>): Promise<boolean> {
    try {
      const r = await fetcher(`${GRAPH}/${cfg.phoneId}/messages`, {
        method: "POST",
        headers: { Authorization: `Bearer ${cfg.token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ messaging_product: "whatsapp", ...payload }),
      });
      if (!r.ok) console.error("whatsapp send failed", r.status);
      return r.ok;
    } catch {
      console.error("whatsapp send failed: network");
      return false;
    }
  }
  return {
    sendText: (to, text) => post({ to, type: "text", text: { body: text, preview_url: false } }),
    sendTemplate: (to, name, params) =>
      post({
        to,
        type: "template",
        template: {
          name,
          language: { code: "ar" },
          components: [{ type: "body", parameters: params.map((text) => ({ type: "text", text })) }],
        },
      }),
  };
}

// Meta signs every webhook body with the app secret; anything else is rejected.
export function validSignature(rawBody: string, header: string | null, appSecret: string): boolean {
  if (!header?.startsWith("sha256=")) return false;
  const want = createHmac("sha256", appSecret).update(rawBody).digest();
  const got = Buffer.from(header.slice(7), "hex");
  return got.length === want.length && timingSafeEqual(got, want);
}
