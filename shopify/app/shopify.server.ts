import "@shopify/shopify-api/adapters/web-api";
import { ApiVersion, shopifyApi } from "@shopify/shopify-api";
import { PrismaSessionStorage } from "@shopify/shopify-app-session-storage-prisma";
import prisma from "./db.server";
import { env } from "./env.server";

export const API_VERSION = ApiVersion.October26;

const appUrl = new URL(process.env.SHOPIFY_APP_URL || env("APP_URL"));

export const shopify = shopifyApi({
  apiKey: env("SHOPIFY_API_KEY"),
  apiSecretKey: env("SHOPIFY_API_SECRET"),
  scopes: process.env.SCOPES?.split(",").filter(Boolean) ?? [],
  hostName: appUrl.host,
  hostScheme: appUrl.protocol === "http:" ? "http" : "https",
  apiVersion: API_VERSION,
  isEmbeddedApp: false,
});

export const sessionStorage = new PrismaSessionStorage(prisma);

export function appUrlFor(path: string): string {
  return new URL(path, appUrl).toString();
}

export async function offlineAccessToken(shop: string): Promise<string | null> {
  const session = await sessionStorage.loadSession(shopify.session.getOfflineId(shop));
  return session?.accessToken ?? null;
}

export async function verifiedWebhook(request: Request): Promise<{ shop: string; topic: string } | null> {
  const rawBody = await request.text();
  const result = await shopify.webhooks.validate({ rawBody, rawRequest: request });
  return result.valid ? { shop: result.domain, topic: result.topic } : null;
}
