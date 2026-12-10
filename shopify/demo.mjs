import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { writeFileSync } from "node:fs";

try {
  writeFileSync(".env", [
    `ENCRYPTION_KEY=${randomBytes(32).toString("base64")}`,
    `RECONCILE_TOKEN=${randomBytes(16).toString("hex")}`,
    "DATABASE_URL=file:dev.sqlite",
    "SIQO_SANDBOX_BASE_URL=https://paymentgateway.siqo-stg.space",
    "",
  ].join("\n"), { flag: "wx", mode: 0o600 });
} catch (error) {
  if (error.code !== "EEXIST") throw error;
}

const args = ["-y", "@shopify/cli@5.1.0", "app", "dev", ...process.argv.slice(2)];
const child = spawn("npx", args, { stdio: "inherit", shell: process.platform === "win32" });
child.on("error", (error) => {
  console.error(error.message);
  process.exitCode = 1;
});
child.on("exit", (code) => {
  process.exitCode = code ?? 1;
});
