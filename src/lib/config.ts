import { z } from "zod";

const schema = z.object({
  DATABASE_URL: z.string().min(1),
  SESSION_SECRET: z.string().min(32).refine((v) => !v.startsWith("change-me")),
  IMAGE_DIR: z.string().min(1),
  WALLET_NUMBER: z.string().optional(),
  WHATSAPP_NUMBER: z.string().optional(),
  MARGIN_SINGLE: z.coerce.number().positive().default(1.8),
  MARGIN_MULTI: z.coerce.number().positive().default(1.2),
  MULTI_THRESHOLD: z.coerce.number().int().positive().default(2),
  LOGISTICS_USD: z.coerce.number().nonnegative().default(10),
  BLOCKED_KEYWORDS: z.string().default(""),
  ALERT_EMAIL_TO: z.string().optional(),
  SMTP_URL: z.string().optional(),
  ENABLED_SOURCES: z.string().default("amazon"), // comma list: amazon, noon
  REFRESH_CRON: z.string().default("0 6 * * *"),
});

export type Config = z.infer<typeof schema>;

export class ConfigError extends Error {
  constructor(public readonly keys: string[]) {
    super(`Missing or invalid config: ${keys.join(", ")}`);
    this.name = "ConfigError";
  }
}

export function loadConfig(env: Record<string, string | undefined> = process.env): Config {
  const result = schema.safeParse(env);
  if (!result.success) {
    const keys = [...new Set(result.error.issues.map((i) => String(i.path[0])))];
    throw new ConfigError(keys);
  }
  return result.data;
}
