import nodemailer from "nodemailer";
import type { Config } from "@/lib/config";

export type Alert = (subject: string, body: string) => Promise<void>;

// Email alert to the owner. When mail is not configured it logs instead,
// so a failure is never silent (it is also stored in import_runs).
export function makeEmailAlert(cfg: Pick<Config, "SMTP_URL" | "ALERT_EMAIL_TO">): Alert {
  return async (subject, body) => {
    if (!cfg.SMTP_URL || !cfg.ALERT_EMAIL_TO) {
      console.error(`[alert not sent: mail not configured] ${subject}: ${body}`);
      return;
    }
    const transport = nodemailer.createTransport(cfg.SMTP_URL);
    await transport.sendMail({
      from: cfg.ALERT_EMAIL_TO,
      to: cfg.ALERT_EMAIL_TO,
      subject: `[gatehub] ${subject}`,
      text: body,
    });
  };
}
