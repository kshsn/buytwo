import { describe, expect, it } from "vitest";
import { ConfigError, loadConfig } from "./config";

const valid = {
  DATABASE_URL: "postgresql://u:p@localhost:5432/db",
  SESSION_SECRET: "x".repeat(32),
  IMAGE_DIR: "/var/www/images",
};

describe("loadConfig", () => {
  it("loads valid config", () => {
    expect(loadConfig(valid).IMAGE_DIR).toBe("/var/www/images");
  });
  it("names the missing key", () => {
    const { DATABASE_URL: _omit, ...rest } = valid;
    void _omit;
    expect(() => loadConfig(rest)).toThrow(ConfigError);
    expect(() => loadConfig(rest)).toThrow(/DATABASE_URL/);
  });
  it("rejects a short session secret", () => {
    expect(() => loadConfig({ ...valid, SESSION_SECRET: "short" })).toThrow(/SESSION_SECRET/);
  });
});
