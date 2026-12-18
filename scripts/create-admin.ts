// Run on the server only:  ADMIN_USER=name ADMIN_PASSWORD=... npm run create-admin
import { createAdmin } from "../src/server/admin";
import { getDb } from "../src/server/db";

async function main() {
  const r = await createAdmin(getDb(), process.env.ADMIN_USER ?? "", process.env.ADMIN_PASSWORD ?? "");
  const msg = {
    weak_password: "Password must be at least 12 characters.",
    empty_username: "ADMIN_USER is empty.",
    exists: "That username already exists. Nothing was changed.",
  } as const;
  console.log(r.ok ? "Admin created." : msg[r.error]);
  process.exit(r.ok ? 0 : 1);
}
main().catch((e) => {
  console.error("Could not create the admin:", e instanceof Error ? e.message : e);
  process.exit(1);
});
