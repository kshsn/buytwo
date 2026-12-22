import { createHmac, timingSafeEqual } from "node:crypto";

const GRAPH = "https://graph.facebook.com/v21.0";
const DIALOG360 = "https://waba-v2.360dialog.io";

export type Provider = "meta" | "360dialog" | "twilio";
export type CloudConfig = { token: string; phoneId?: string; provider?: Provider };
export type FetchLike = (url: string, init: { method: string; headers: Record<string, string>; body: string }) => Promise<{ ok: boolean; status: number }>;

export type CloudSender = {
  sendText(to: string, text: string): Promise<boolean>;
  sendTemplate(to: string, name: string, params: string[]): Promise<boolean>;
};

// Where and how a message is posted: Meta's own Cloud API, or 360dialog (same body, other address and key header).
export function sendTarget(cfg: CloudConfig): { url: string; headers: Record<string, string> } {
  if (cfg.provider === "360dialog") {
    return { url: `${DIALOG360}/messages`, headers: { "D360-API-KEY": cfg.token, "Content-Type": "application/json" } };
  }
  return { url: `${GRAPH}/${cfg.phoneId}/messages`, headers: { Authorization: `Bearer ${cfg.token}`, "Content-Type": "application/json" } };
}

// Sends through the WhatsApp Cloud API. Never throws: a failed send returns false and the order flow goes on.
export function makeCloudSender(cfg: CloudConfig, fetcher: FetchLike = fetch as unknown as FetchLike): CloudSender {
  async function post(payload: Record<string, unknown>): Promise<boolean> {
    try {
      const { url, headers } = sendTarget(cfg);
      const r = await fetcher(url, {
        method: "POST",
        headers,
        body: JSON.stringify({ messaging_product: "whatsapp", recipient_type: "individual", ...payload }),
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

// 360dialog does not sign bodies; it sends back a secret header we set when registering the webhook.
export function validSharedSecret(header: string | null, secret: string): boolean {
  if (!header) return false;
  const want = Buffer.from(secret);
  const got = Buffer.from(header);
  return got.length === want.length && timingSafeEqual(got, want);
}
