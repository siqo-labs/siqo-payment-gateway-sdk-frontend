import { shopify } from "../shopify.server";
import { findShop } from "../siqo/shops.server";

export async function installedShop(request: Request): Promise<string | null> {
  const shop = shopify.utils.sanitizeShop(request.headers.get("Shopify-Shop-Domain") ?? "");
  return shop && (await findShop(shop)) ? shop : null;
}

export async function jsonBody<T>(request: Request): Promise<T | null> {
  try {
    return (await request.json()) as T;
  } catch {
    return null;
  }
}

export function isHttpsUrl(value: unknown): value is string {
  try {
    return typeof value === "string" && new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}
