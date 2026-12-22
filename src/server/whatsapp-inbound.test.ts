import { createHmac } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { makeCloudSender, validSignature, type FetchLike } from "./whatsapp-cloud";
import { handleInbound, parseInbound, type Inbound } from "./whatsapp-inbound";
import { makeNotifier } from "./whatsapp-notify";

const fakeSender = () => ({ sendText: vi.fn(async () => true), sendTemplate: vi.fn(async () => true) });
const m = (o: Partial<Inbound>): Inbound => ({ id: "m1", from: "967771234567", type: "text", text: "", ...o });

describe("handleInbound", () => {
  it("answers a delivery question once even if Meta retries", async () => {
    const sender = fakeSender();
    const deps = { sender, lookupOrder: async () => null };
    expect(await handleInbound([m({ text: "كم يوم التوصيل" })], deps)).toBe(1);
    expect(await handleInbound([m({ text: "كم يوم التوصيل" })], deps)).toBe(0);
    expect(sender.sendText).toHaveBeenCalledTimes(1);
  });
  it("acknowledges an order with its total and the wallet", async () => {
    const sender = fakeSender();
    await handleInbound([m({ text: "طلب جديد GH-00007\nالاسم: أحمد" })], { sender, walletNumber: "WALLET1", lookupOrder: async () => ({ totalCents: 4000 }) });
    const text = (sender.sendText.mock.calls[0] as unknown as [string, string])[1];
    expect(text).toContain("GH-00007");
    expect(text).toContain("WALLET1");
    expect(text).toContain("150");
  });
  it("sends the welcome once a day to unknown questions, then stays quiet", async () => {
    const sender = fakeSender();
    const deps = { sender, lookupOrder: async () => null, now: () => 1_700_000_000_000 };
    await handleInbound([m({ id: "a", text: "هل المقاس واسع" })], deps);
    await handleInbound([m({ id: "b", text: "وماذا عن اللون" })], deps);
    expect(sender.sendText).toHaveBeenCalledTimes(1);
  });
  it("thanks the customer for a payment slip photo", async () => {
    const sender = fakeSender();
    await handleInbound([m({ type: "image" })], { sender, lookupOrder: async () => null });
    expect(sender.sendText).toHaveBeenCalledTimes(1);
  });
});

describe("parseInbound", () => {
  it("reads messages and ignores status receipts", () => {
    const body = { entry: [{ changes: [{ value: { messages: [{ id: "x", from: "1", type: "text", text: { body: "hi" } }] } }, { value: {} }] }] };
    expect(parseInbound(body)).toEqual([{ id: "x", from: "1", type: "text", text: "hi" }]);
    expect(parseInbound({ nope: 1 })).toBeNull();
  });
});

describe("validSignature", () => {
  it("accepts Meta's HMAC and rejects anything else", () => {
    const body = '{"a":1}';
    const sig = "sha256=" + createHmac("sha256", "secret").update(body).digest("hex");
    expect(validSignature(body, sig, "secret")).toBe(true);
    expect(validSignature(body, sig, "other")).toBe(false);
    expect(validSignature(body, null, "secret")).toBe(false);
    expect(validSignature(body, "sha256=zz", "secret")).toBe(false);
  });
});

describe("notifier and sender", () => {
  it("sends the shipped template to the normalised number", async () => {
    const fetcher = vi.fn<FetchLike>(async () => ({ ok: true, status: 200 }));
    const send = makeNotifier(makeCloudSender({ token: "T", phoneId: "P" }, fetcher));
    expect(await send({ number: 5, city: "تعز", phone: "0771234567" }, "shipped")).toBe(true);
    const [url, init] = fetcher.mock.calls[0];
    expect(url).toContain("/P/messages");
    const body = JSON.parse(init.body);
    expect(body.to).toBe("967771234567");
    expect(body.template.name).toBe("gatehub_order_shipped");
    expect(body.template.components[0].parameters.map((p: { text: string }) => p.text)).toEqual(["GH-00005", "تعز"]);
  });
  it("sends nothing for statuses without a template or a bad number", async () => {
    const fetcher = vi.fn<FetchLike>(async () => ({ ok: true, status: 200 }));
    const send = makeNotifier(makeCloudSender({ token: "T", phoneId: "P" }, fetcher));
    expect(await send({ number: 5, city: "عدن", phone: "0771234567" }, "slip_received")).toBe(false);
    expect(await send({ number: 5, city: "عدن", phone: "12" }, "shipped")).toBe(false);
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("returns false instead of throwing when the network fails", async () => {
    const send = makeCloudSender({ token: "T", phoneId: "P" }, async () => { throw new Error("down"); });
    expect(await send.sendText("1", "x")).toBe(false);
  });
});
