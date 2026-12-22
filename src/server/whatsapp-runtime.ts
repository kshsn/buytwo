import { makeCloudSender, type CloudSender, type Provider } from "./whatsapp-cloud";

export type WhatsAppEnv = { sender: CloudSender; provider: Provider; appSecret: string; verifyToken: string; walletNumber?: string };

// Automation is on only when its settings exist; otherwise the site works as before.
// Meta direct: token, phone id, app secret, verify token. 360dialog (WHATSAPP_PROVIDER=360dialog): api key + webhook secret.
export function whatsappFromEnv(env: Record<string, string | undefined> = process.env): WhatsAppEnv | null {
  const { WHATSAPP_TOKEN: token, WHATSAPP_PHONE_ID: phoneId, WHATSAPP_APP_SECRET: appSecret, WHATSAPP_VERIFY_TOKEN: verifyToken } = env;
  const walletNumber = env.WALLET_NUMBER || undefined;
  if (env.WHATSAPP_PROVIDER === "360dialog") {
    if (!token || !appSecret) return null;
    return { sender: makeCloudSender({ token, provider: "360dialog" }), provider: "360dialog", appSecret, verifyToken: verifyToken ?? "", walletNumber };
  }
  if (!token || !phoneId || !appSecret || !verifyToken) return null;
  return { sender: makeCloudSender({ token, phoneId }), provider: "meta", appSecret, verifyToken, walletNumber };
}
