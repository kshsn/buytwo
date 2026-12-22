import { describe, expect, it } from "vitest";
import { makeCloudSender, sendTarget, validSharedSecret, type FetchLike } from "./whatsapp-cloud";
import { whatsappFromEnv } from "./whatsapp-runtime";

describe("sendTarget", () => {
  it("uses the 360dialog address and API key header for 360dialog", () => {
    const t = sendTarget({ token: "KEY", provider: "360dialog" });
    expect(t.url).toBe("https://waba-v2.360dialog.io/messages");
    expect(t.headers["D360-API-KEY"]).toBe("KEY");
    expect(t.headers.Authorization).toBeUndefined();
  });

  it("uses the Graph address and bearer token for Meta direct", () => {
    const t = sendTarget({ token: "TOK", phoneId: "123" });
    expect(t.url).toBe("https://graph.facebook.com/v21.0/123/messages");
    expect(t.headers.Authorization).toBe("Bearer TOK");
  });
});

describe("makeCloudSender", () => {
  it("posts a text message body to the 360dialog address", async () => {
    const calls: { url: string; body: string }[] = [];
    const fetcher: FetchLike = async (url, init) => { calls.push({ url, body: init.body }); return { ok: true, status: 200 }; };
    const ok = await makeCloudSender({ token: "KEY", provider: "360dialog" }, fetcher).sendText("967700000000", "hi");
    expect(ok).toBe(true);
    expect(calls[0].url).toBe("https://waba-v2.360dialog.io/messages");
    expect(JSON.parse(calls[0].body)).toMatchObject({ messaging_product: "whatsapp", to: "967700000000", type: "text" });
  });

  it("returns false instead of throwing when the network fails", async () => {
    const fetcher: FetchLike = async () => { throw new Error("down"); };
    expect(await makeCloudSender({ token: "KEY", provider: "360dialog" }, fetcher).sendText("1", "x")).toBe(false);
  });
});

describe("validSharedSecret", () => {
  it("accepts the matching secret", () => expect(validSharedSecret("s3cret", "s3cret")).toBe(true));
  it("rejects a wrong secret", () => expect(validSharedSecret("other!", "s3cret")).toBe(false));
  it("rejects a missing header", () => expect(validSharedSecret(null, "s3cret")).toBe(false));
});

describe("whatsappFromEnv", () => {
  it("is off when nothing is set", () => expect(whatsappFromEnv({})).toBeNull());

  it("turns on for 360dialog with just an API key and a webhook secret", () => {
    const wa = whatsappFromEnv({ WHATSAPP_PROVIDER: "360dialog", WHATSAPP_TOKEN: "KEY", WHATSAPP_APP_SECRET: "s" });
    expect(wa?.provider).toBe("360dialog");
  });

  it("stays off for 360dialog when the webhook secret is missing", () => {
    expect(whatsappFromEnv({ WHATSAPP_PROVIDER: "360dialog", WHATSAPP_TOKEN: "KEY" })).toBeNull();
  });

  it("still needs all four settings for Meta direct", () => {
    expect(whatsappFromEnv({ WHATSAPP_TOKEN: "t", WHATSAPP_PHONE_ID: "1", WHATSAPP_APP_SECRET: "s" })).toBeNull();
  });
});
