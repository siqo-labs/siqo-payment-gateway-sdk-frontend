import { execFileSync } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PaymentStatus, SiqoClient, SiqoError } from "@siqo-labs/siqo-payment-gateway";
import { createServer } from "vite";

const STAGING_URL = "https://paymentgateway.siqo-stg.space";
const HOST = "127.0.0.1";
const PORT = 18767;
const ORIGIN = `http://${HOST}:${PORT}`;
const SHOP = "siqo-local-staging.myshopify.com";
const STATUS_NAMES = new Map(Object.entries(PaymentStatus).map(([name, value]) => [value, name]));

function reportError(error) {
  const code = error instanceof SiqoError && /^PG\d+$/.test(error.code ?? "") ? ` (${error.code})` : "";
  return `SIQO staging request failed${code}. Check the staging credentials and try again.`;
}

async function run() {
  const [currency = "MYR", amount = "100.00"] = process.argv.slice(2);
  if (process.argv.length > 4 || !/^[A-Z]{3}$/.test(currency) || !/^\d+(\.\d{1,2})?$/.test(amount) || !Number.isFinite(Number(amount)) || Number(amount) <= 0) {
    throw new Error("Use npm run staging:local -- MYR 100.00 with a valid currency and positive amount.");
  }

  const apiKey = process.env.SIQO_STAGING_API_KEY?.trim();
  const apiSecret = process.env.SIQO_STAGING_API_SECRET?.trim();
  delete process.env.SIQO_STAGING_API_KEY;
  delete process.env.SIQO_STAGING_API_SECRET;
  if (!apiKey || !apiSecret) throw new Error("Enter a SIQO staging API key and secret.");

  const client = new SiqoClient({ apiKey, apiSecret, environment: "sandbox", baseUrl: STAGING_URL });
  let currencies;
  let assets;
  try {
    [currencies, assets] = await Promise.all([client.payments.supportedFiatCurrencies(), client.assets.listActive()]);
  } catch (error) {
    throw new Error(reportError(error));
  }
  if (!currencies.includes(currency)) throw new Error(`SIQO staging does not list ${currency} as a supported fiat currency.`);
  if (assets.length === 0) throw new Error("SIQO staging returned no active payment assets.");

  const temp = await mkdtemp(join(tmpdir(), "siqo-shopify-staging-"));
  let server;
  let db;
  let session;
  try {
    const database = join(temp, "staging.sqlite");
    await writeFile(database, "", { mode: 0o600 });
    Object.assign(process.env, {
      DATABASE_URL: `file:${database}`,
      SHOPIFY_APP_URL: ORIGIN,
      SHOPIFY_API_KEY: "local-staging-preview",
      SHOPIFY_API_SECRET: randomBytes(24).toString("hex"),
      ENCRYPTION_KEY: randomBytes(32).toString("base64"),
      RECONCILE_TOKEN: randomBytes(24).toString("hex"),
      SIQO_SANDBOX_BASE_URL: STAGING_URL,
      PORT: String(PORT),
    });
    execFileSync(process.execPath, ["node_modules/prisma/build/index.js", "migrate", "deploy"], { stdio: "ignore" });

    server = await createServer({
      server: { host: HOST, port: PORT, strictPort: true, cors: false },
      plugins: [{
        name: "siqo-local-staging-result",
        configureServer(vite) {
          vite.middlewares.use(async (request, response, next) => {
            if (request.method !== "GET" || !session || request.url?.split("?")[0] !== `/pay/${session.token}/return`) return next();
            response.setHeader("Content-Type", "text/plain; charset=utf-8");
            response.setHeader("Cache-Control", "no-store");
            try {
              const current = await db.paymentSession.findUniqueOrThrow({ where: { id: session.id } });
              const payment = current.siqoPaymentId && await client.payments.retrieve(current.siqoPaymentId);
              const status = payment ? STATUS_NAMES.get(payment.status) ?? `Unknown (${payment.status})` : "Payment not started";
              response.end(`SIQO staging payment status: ${status}\n\nRefresh to check again. This session was created locally and has no Shopify order.\n`);
            } catch (error) {
              response.statusCode = 502;
              response.end(reportError(error));
            }
          });
        },
      }],
    });
    const { default: prisma } = await server.ssrLoadModule("/app/db.server.ts");
    db = prisma;
    const { ensureShop, saveSettings } = await server.ssrLoadModule("/app/siqo/shops.server.ts");
    const { createPaymentSession } = await server.ssrLoadModule("/app/payments/sessions.server.ts");
    await ensureShop(SHOP);
    await saveSettings(SHOP, {
      accountName: "SIQO staging preview",
      allowedAssets: ["ALL"],
      credentials: { sandbox: { apiKey, apiSecret, webhookSecret: randomBytes(24).toString("hex") } },
    });
    const id = randomUUID();
    const input = { id, gid: `gid://shopify/PaymentSession/${id}`, shop: SHOP, amount, currency, buyerLocale: "en", test: true };
    session = await createPaymentSession({ ...input, cancelUrl: ORIGIN });
    const buyerUrl = `${ORIGIN}/pay/${session.token}`;
    session = await db.paymentSession.update({ where: { id }, data: { cancelUrl: `${buyerUrl}/return` } });
    await server.listen();
    console.log(`Open the buyer page: ${buyerUrl}`);
    console.log(`Check SIQO payment status: ${buyerUrl}/return`);
    console.log("Use staging test payments only. Press Ctrl+C to close the preview.");
    await new Promise((resolve) => {
      process.once("SIGINT", resolve);
      process.once("SIGTERM", resolve);
    });
  } finally {
    try {
      await server?.close();
      await db?.$disconnect();
    } finally {
      await rm(temp, { recursive: true, force: true });
    }
  }
}

run().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
