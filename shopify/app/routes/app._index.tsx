import type { Shop } from "@prisma/client";
import { SiqoError } from "@siqo-labs/siqo-payment-gateway";
import { Form, useActionData, useLoaderData, type ActionFunctionArgs, type LoaderFunctionArgs } from "react-router";
import { requireShop } from "../admin.server";
import { env } from "../env.server";
import { PaymentsApi } from "../payments/shopify-payments.server";
import { appUrlFor } from "../shopify.server";
import { activeAssets, ALL_ASSETS, DEFAULT_ASSET, type AssetOption } from "../siqo/assets.server";
import { siqoClient } from "../siqo/client.server";
import { allowedAssets, credentials, ensureShop, markReady, MODES, saveSettings, type Credentials, type Mode } from "../siqo/shops.server";

const LABELS: Record<Mode, string> = { sandbox: "Sandbox (test orders)", production: "Production (real payments)" };
const KEY_FIELDS = ["apiKey", "apiSecret", "webhookSecret"] as const;

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const shop = await ensureShop(await requireShop(request));
  return {
    shop: shop.shop,
    accountName: shop.accountName,
    ready: shop.ready,
    allowed: allowedAssets(shop),
    choices: [
      { value: DEFAULT_ASSET, label: "Tether (USDT) on all available networks" },
      { value: ALL_ASSETS, label: "All cryptocurrencies supported by SIQO" },
      ...(await assetChoices(shop)).map(({ value, label }) => ({ value, label })),
    ],
    settingsUrl: `https://${shop.shop}/services/payments_partners/gateways/${env("SHOPIFY_API_KEY")}/settings`,
    modes: MODES.map((mode) => ({
      mode,
      label: LABELS[mode],
      apiKey: credentials(shop, mode)?.apiKey ?? "",
      webhookUrl: appUrlFor(`/webhooks/siqo/${shop.webhookToken}/${mode}`),
    })),
  };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const shop = await ensureShop(await requireShop(request));
  const form = await request.formData();
  const messages: string[] = [];
  const updated: Partial<Record<Mode, Credentials>> = {};

  for (const mode of MODES) {
    const current = credentials(shop, mode);
    const entered = Object.fromEntries(KEY_FIELDS.map((field) => [field, String(form.get(`${mode}.${field}`) ?? "").trim()]));
    if (KEY_FIELDS.every((field) => entered[field] === "")) {
      continue;
    }
    const merged = Object.fromEntries(KEY_FIELDS.map((field) => [field, entered[field] || current?.[field] || ""])) as unknown as Credentials;
    if (KEY_FIELDS.some((field) => merged[field] === "")) {
      messages.push(`${LABELS[mode]}: enter the API key, API secret and webhook signing secret.`);
      continue;
    }
    updated[mode] = merged;
  }

  const allowed = form.getAll("assets").map(String);
  const saved = await saveSettings(shop.shop, {
    accountName: String(form.get("accountName") ?? "").trim(),
    allowedAssets: allowed,
    credentials: updated,
  });

  const connected = await checkConnections(saved, messages);
  const ready = connected && saved.accountName !== "";
  try {
    await (await PaymentsApi.forShop(saved.shop)).configure(saved.accountName, ready);
    await markReady(saved.shop, ready);
    messages.push(ready ? "Saved. SIQO is ready to activate in Shopify." : "Saved. Add your account name and working keys to activate.");
  } catch (error) {
    messages.push(`Saved, but Shopify did not accept the configuration: ${(error as Error).message}`);
  }
  return { messages };
};

async function checkConnections(shop: Shop, messages: string[]): Promise<boolean> {
  let connected = false;
  for (const mode of MODES) {
    const client = siqoClient(shop, mode);
    if (!client) {
      continue;
    }
    try {
      const count = (await client.assets.listActive()).length;
      messages.push(`${LABELS[mode]}: connected, ${count} coins available.`);
      connected = true;
    } catch (error) {
      const code = error instanceof SiqoError ? error.code : "";
      messages.push(`${LABELS[mode]}: SIQO rejected the connection${code ? ` (${code})` : ""}. Check that the keys belong to this environment.`);
    }
  }
  return connected;
}

async function assetChoices(shop: Shop): Promise<AssetOption[]> {
  for (const mode of ["production", "sandbox"] as const) {
    const client = siqoClient(shop, mode);
    if (client) {
      return activeAssets(client, `${shop.shop}:${mode}`).catch(() => []);
    }
  }
  return [];
}

export default function Settings() {
  const data = useLoaderData<typeof loader>();
  const result = useActionData<typeof action>();

  return (
    <>
      <header className="settings-head">
        <img src="/siqo-logo.svg" alt="SIQO" width="88" height="23" />
        <h1>Payment Gateway</h1>
        <p className="muted">{data.shop}</p>
        <span className={data.ready ? "status ready" : "status"}>{data.ready ? "Ready" : "Not ready"}</span>
      </header>
      {result?.messages.map((message) => <p className="notice" key={message}>{message}</p>)}
      <Form method="post">
        <fieldset>
          <label>
            SIQO Business account name
            <input type="text" name="accountName" defaultValue={data.accountName} required />
          </label>
        </fieldset>
        {data.modes.map(({ mode, label, apiKey, webhookUrl }) => (
          <fieldset key={mode}>
            <legend>{label}</legend>
            <label>
              API key
              <input type="text" name={`${mode}.apiKey`} placeholder={apiKey || "Not set"} autoComplete="off" />
            </label>
            <label>
              API secret
              <input type="password" name={`${mode}.apiSecret`} placeholder={apiKey ? "Saved — leave blank to keep" : ""} autoComplete="off" />
            </label>
            <label>
              Webhook signing secret
              <input type="password" name={`${mode}.webhookSecret`} placeholder={apiKey ? "Saved — leave blank to keep" : ""} autoComplete="off" />
            </label>
            <p className="muted webhook">Webhook URL for SIQO Business <code>{webhookUrl}</code></p>
          </fieldset>
        ))}
        <fieldset>
          <legend>Accepted cryptocurrencies</legend>
          {data.choices.map((choice) => (
            <label className="check" key={choice.value}>
              <input type="checkbox" name="assets" value={choice.value} defaultChecked={data.allowed.includes(choice.value)} /> {choice.label}
            </label>
          ))}
        </fieldset>
        <button type="submit">Save</button>
      </Form>
      <p><a href={data.settingsUrl}>Return to Shopify</a></p>
    </>
  );
}
