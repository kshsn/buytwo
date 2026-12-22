import { createHmac, timingSafeEqual } from "node:crypto";
import type { CloudSender, FetchLike } from "./whatsapp-cloud";
import type { Inbound } from "./whatsapp-inbound";

export type TwilioConfig = {
  accountSid: string;
  authToken: string;
  from: string; // the business number, e.g. +201119828889
  // status template name -> Twilio Content SID (HX...), as approved in Twilio
  templates: Record<string, string>;
};

// Sends through Twilio's WhatsApp API. Never throws: a failed send returns false and the order flow goes on.
export function makeTwilioSender(cfg: TwilioConfig, fetcher: FetchLike = fetch as unknown as FetchLike): CloudSender {
  const url = `https://api.twilio.com/2010-04-01/Accounts/${cfg.accountSid}/Messages.json`;
  const auth = `Basic ${Buffer.from(`${cfg.accountSid}:${cfg.authToken}`).toString("base64")}`;
  async function post(fields: Record<string, string>): Promise<boolean> {
    try {
      const r = await fetcher(url, {
        method: "POST",
        headers: { Authorization: auth, "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams(fields).toString(),
      });
      if (!r.ok) console.error("whatsapp send failed", r.status);
      return r.ok;
    } catch {
      console.error("whatsapp send failed: network");
      return false;
    }
  }
  const base = (to: string) => ({ From: `whatsapp:${cfg.from}`, To: `whatsapp:+${to}` });
  return {
    sendText: (to, text) => post({ ...base(to), Body: text }),
    sendTemplate: (to, name, params) => {
      const sid = cfg.templates[name];
      if (!sid) {
        console.error("whatsapp template has no Twilio content id", name);
        return Promise.resolve(false);
      }
      return post({ ...base(to), ContentSid: sid, ContentVariables: JSON.stringify(Object.fromEntries(params.map((p, i) => [String(i + 1), p]))) });
    },
  };
}

// Twilio signs the full webhook address plus every form field (sorted by name) with the account auth token.
export function validTwilioSignature(url: string, params: URLSearchParams, header: string | null, authToken: string): boolean {
  if (!header) return false;
  const keys = [...new Set([...params.keys()])].sort();
  const data = url + keys.map((k) => k + (params.get(k) ?? "")).join("");
  const want = createHmac("sha1", authToken).update(data).digest();
  const got = Buffer.from(header, "base64");
  return got.length === want.length && timingSafeEqual(got, want);
}

// Turns Twilio's form fields into the same shape the rest of the automation reads. A photo or file counts as a payment slip.
export function parseTwilioInbound(params: URLSearchParams): Inbound[] | null {
  const id = params.get("MessageSid");
  const from = (params.get("From") ?? "").replace(/^whatsapp:\+?/, "").replace(/\D/g, "");
  if (!id || !from) return null;
  const media = Number(params.get("NumMedia") ?? "0") > 0;
  const kind = params.get("MediaContentType0") ?? "";
  const type = media ? (kind.startsWith("image/") ? "image" : "document") : "text";
  return [{ id, from, type, text: params.get("Body") ?? "" }];
}
