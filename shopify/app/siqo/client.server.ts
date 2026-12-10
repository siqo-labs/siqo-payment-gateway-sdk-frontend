import type { Shop } from "@prisma/client";
import { SiqoClient } from "@siqo-labs/siqo-payment-gateway";
import { credentials, type Mode } from "./shops.server";

const APP_INFO = "siqo-payment-gateway-shopify/0.1.0";

export function siqoClient(shop: Shop, mode: Mode): SiqoClient | null {
  const keys = credentials(shop, mode);
  if (!keys) {
    return null;
  }
  return new SiqoClient({
    apiKey: keys.apiKey,
    apiSecret: keys.apiSecret,
    environment: mode,
    baseUrl: mode === "sandbox" ? process.env.SIQO_SANDBOX_BASE_URL || undefined : undefined,
    appInfo: APP_INFO,
  });
}
