import { makeCloudSender, type CloudSender, type Provider } from "./whatsapp-cloud";
import { makeTwilioSender } from "./whatsapp-twilio";

export type WhatsAppEnv = {
  sender: CloudSender;
  provider: Provider;
  appSecret: string; // Meta app secret, 360dialog webhook secret, or Twilio auth token
  verifyToken: string;
  webhookUrl: string;
  walletNumber?: string;
};

const WEBHOOK = "https://gatehub.store/api/whatsapp/webhook";

// Automation is on only when its settings exist; otherwise the site works as before.
// Meta direct: token, phone id, app secret, verify token. 360dialog (WHATSAPP_PROVIDER=360dialog): api key + webhook secret.
// Twilio (WHATSAPP_PROVIDER=twilio): account sid, auth token, business number, and a content id per status template.
export function whatsappFromEnv(env: Record<string, string | undefined> = process.env): WhatsAppEnv | null {
  const { WHATSAPP_TOKEN: token, WHATSAPP_PHONE_ID: phoneId, WHATSAPP_APP_SECRET: appSecret, WHATSAPP_VERIFY_TOKEN: verifyToken } = env;
  const walletNumber = env.WALLET_NUMBER || undefined;
  const webhookUrl = env.WHATSAPP_WEBHOOK_URL || WEBHOOK;
  if (env.WHATSAPP_PROVIDER === "twilio") {
    const { TWILIO_ACCOUNT_SID: accountSid, TWILIO_AUTH_TOKEN: authToken, TWILIO_WHATSAPP_FROM: from } = env;
    if (!accountSid || !authToken || !from) return null;
    const templates: Record<string, string> = {};
    if (env.TWILIO_TEMPLATE_PAYMENT_CONFIRMED) templates.gatehub_payment_confirmed = env.TWILIO_TEMPLATE_PAYMENT_CONFIRMED;
    if (env.TWILIO_TEMPLATE_ORDER_BOUGHT) templates.gatehub_order_bought = env.TWILIO_TEMPLATE_ORDER_BOUGHT;
    if (env.TWILIO_TEMPLATE_ORDER_SHIPPED) templates.gatehub_order_shipped = env.TWILIO_TEMPLATE_ORDER_SHIPPED;
    return { sender: makeTwilioSender({ accountSid, authToken, from, templates }), provider: "twilio", appSecret: authToken, verifyToken: "", webhookUrl, walletNumber };
  }
  if (env.WHATSAPP_PROVIDER === "360dialog") {
    if (!token || !appSecret) return null;
    return { sender: makeCloudSender({ token, provider: "360dialog" }), provider: "360dialog", appSecret, verifyToken: verifyToken ?? "", webhookUrl, walletNumber };
  }
  if (!token || !phoneId || !appSecret || !verifyToken) return null;
  return { sender: makeCloudSender({ token, phoneId }), provider: "meta", appSecret, verifyToken, webhookUrl, walletNumber };
}
