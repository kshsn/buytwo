import { makeCloudSender, type CloudSender } from "./whatsapp-cloud";

export type WhatsAppEnv = { sender: CloudSender; appSecret: string; verifyToken: string; walletNumber?: string };

// Automation is on only when all four Cloud API settings exist; otherwise the site works as before.
export function whatsappFromEnv(env: Record<string, string | undefined> = process.env): WhatsAppEnv | null {
  const { WHATSAPP_TOKEN: token, WHATSAPP_PHONE_ID: phoneId, WHATSAPP_APP_SECRET: appSecret, WHATSAPP_VERIFY_TOKEN: verifyToken } = env;
  if (!token || !phoneId || !appSecret || !verifyToken) return null;
  return { sender: makeCloudSender({ token, phoneId }), appSecret, verifyToken, walletNumber: env.WALLET_NUMBER || undefined };
}
