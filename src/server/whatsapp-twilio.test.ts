import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import type { FetchLike } from "./whatsapp-cloud";
import { whatsappFromEnv } from "./whatsapp-runtime";
import { makeTwilioSender, parseTwilioInbound, validTwilioSignature } from "./whatsapp-twilio";

const cfg = { accountSid: "ACtest", authToken: "tok", from: "+201000000000", templates: { gatehub_order_shipped: "HX123" } };

function capture() {
  const calls: { url: string; headers: Record<string, string>; body: string }[] = [];
  const fetcher: FetchLike = async (url, init) => { calls.push({ url, headers: init.headers, body: init.body }); return { ok: true, status: 201 }; };
  return { calls, fetcher };
}

describe("makeTwilioSender", () => {
  it("posts a text as a form to the account's Messages address with basic auth", async () => {
    const { calls, fetcher } = capture();
    const ok = await makeTwilioSender(cfg, fetcher).sendText("967700000000", "hello");
    const form = new URLSearchParams(calls[0].body);
    expect(ok).toBe(true);
    expect(calls[0].url).toBe("https://api.twilio.com/2010-04-01/Accounts/ACtest/Messages.json");
    expect(calls[0].headers.Authorization).toBe(`Basic ${Buffer.from("ACtest:tok").toString("base64")}`);
    expect([form.get("From"), form.get("To"), form.get("Body")]).toEqual(["whatsapp:+201000000000", "whatsapp:+967700000000", "hello"]);
  });

  it("sends a template by its content id with numbered variables", async () => {
    const { calls, fetcher } = capture();
    await makeTwilioSender(cfg, fetcher).sendTemplate("967700000000", "gatehub_order_shipped", ["GH-00007", "عدن"]);
    const form = new URLSearchParams(calls[0].body);
    expect(form.get("ContentSid")).toBe("HX123");
    expect(JSON.parse(form.get("ContentVariables") ?? "{}")).toEqual({ 1: "GH-00007", 2: "عدن" });
  });

  it("does not send a template that has no content id", async () => {
    const { calls, fetcher } = capture();
    expect(await makeTwilioSender(cfg, fetcher).sendTemplate("967700000000", "gatehub_order_bought", ["GH-1"])).toBe(false);
    expect(calls).toHaveLength(0);
  });

  it("returns false instead of throwing when the network fails", async () => {
    const fetcher: FetchLike = async () => { throw new Error("down"); };
    expect(await makeTwilioSender(cfg, fetcher).sendText("1", "x")).toBe(false);
  });
});

describe("validTwilioSignature", () => {
  const url = "https://gatehub.store/api/whatsapp/webhook";
  const params = new URLSearchParams({ From: "whatsapp:+967700000000", Body: "hi", MessageSid: "SM1" });
  const sign = (token: string) => createHmac("sha1", token).update(url + "Body" + "hi" + "From" + "whatsapp:+967700000000" + "MessageSid" + "SM1").digest("base64");

  it("accepts a signature made with the auth token over the sorted fields", () => {
    expect(validTwilioSignature(url, params, sign("tok"), "tok")).toBe(true);
  });
  it("rejects a signature made with another token", () => {
    expect(validTwilioSignature(url, params, sign("other"), "tok")).toBe(false);
  });
  it("rejects a missing signature", () => {
    expect(validTwilioSignature(url, params, null, "tok")).toBe(false);
  });
  it("rejects a body that was changed after signing", () => {
    const changed = new URLSearchParams({ From: "whatsapp:+967700000000", Body: "bye", MessageSid: "SM1" });
    expect(validTwilioSignature(url, changed, sign("tok"), "tok")).toBe(false);
  });
});

describe("parseTwilioInbound", () => {
  it("reads a text message", () => {
    const p = new URLSearchParams({ MessageSid: "SM1", From: "whatsapp:+967700000000", Body: "مرحبا", NumMedia: "0" });
    expect(parseTwilioInbound(p)).toEqual([{ id: "SM1", from: "967700000000", type: "text", text: "مرحبا" }]);
  });
  it("treats a photo as an image so it counts as a payment slip", () => {
    const p = new URLSearchParams({ MessageSid: "SM2", From: "whatsapp:+967700000000", NumMedia: "1", MediaContentType0: "image/jpeg" });
    expect(parseTwilioInbound(p)?.[0].type).toBe("image");
  });
  it("treats a pdf as a document", () => {
    const p = new URLSearchParams({ MessageSid: "SM3", From: "whatsapp:+967700000000", NumMedia: "1", MediaContentType0: "application/pdf" });
    expect(parseTwilioInbound(p)?.[0].type).toBe("document");
  });
  it("returns null when the message id is missing", () => {
    expect(parseTwilioInbound(new URLSearchParams({ From: "whatsapp:+967700000000" }))).toBeNull();
  });
});

describe("whatsappFromEnv for Twilio", () => {
  const base = { WHATSAPP_PROVIDER: "twilio", TWILIO_ACCOUNT_SID: "ACx", TWILIO_AUTH_TOKEN: "tok", TWILIO_WHATSAPP_FROM: "+201000000000" };
  it("turns on with an account sid, auth token and business number", () => {
    expect(whatsappFromEnv(base)?.provider).toBe("twilio");
  });
  it("stays off when the business number is missing", () => {
    expect(whatsappFromEnv({ ...base, TWILIO_WHATSAPP_FROM: undefined })).toBeNull();
  });
});
