import type { Shop } from "@prisma/client";
import prisma from "../db.server";
import { decrypt, encrypt, randomToken } from "./crypto.server";

export type Mode = "sandbox" | "production";

export const MODES: Mode[] = ["sandbox", "production"];

export interface Credentials {
  apiKey: string;
  apiSecret: string;
  webhookSecret: string;
}

export function modeFor(test: boolean): Mode {
  return test ? "sandbox" : "production";
}

export function isMode(value: string): value is Mode {
  return (MODES as string[]).includes(value);
}

export function findShop(shop: string): Promise<Shop | null> {
  return prisma.shop.findUnique({ where: { shop } });
}

export function findShopByWebhookToken(webhookToken: string): Promise<Shop | null> {
  return prisma.shop.findUnique({ where: { webhookToken } });
}

export function ensureShop(shop: string): Promise<Shop> {
  return prisma.shop.upsert({ where: { shop }, update: {}, create: { shop, webhookToken: randomToken() } });
}

export function credentials(shop: Shop, mode: Mode): Credentials | null {
  const sealed = mode === "sandbox" ? shop.sandboxCredentials : shop.productionCredentials;
  return sealed ? (JSON.parse(decrypt(sealed)) as Credentials) : null;
}

export function allowedAssets(shop: Shop): string[] {
  return JSON.parse(shop.allowedAssets) as string[];
}

export interface ShopSettings {
  accountName: string;
  allowedAssets: string[];
  credentials: Partial<Record<Mode, Credentials>>;
}

export function saveSettings(shop: string, settings: ShopSettings): Promise<Shop> {
  const sealed = (mode: Mode) => {
    const value = settings.credentials[mode];
    return value ? encrypt(JSON.stringify(value)) : undefined;
  };
  return prisma.shop.update({
    where: { shop },
    data: {
      accountName: settings.accountName,
      allowedAssets: JSON.stringify(settings.allowedAssets),
      sandboxCredentials: sealed("sandbox"),
      productionCredentials: sealed("production"),
    },
  });
}

export function markReady(shop: string, ready: boolean): Promise<Shop> {
  return prisma.shop.update({ where: { shop }, data: { ready } });
}

export async function deleteShopData(shop: string): Promise<void> {
  await prisma.$transaction([
    prisma.paymentSession.deleteMany({ where: { shop } }),
    prisma.refundSession.deleteMany({ where: { shop } }),
    prisma.session.deleteMany({ where: { shop } }),
    prisma.shop.deleteMany({ where: { shop } }),
  ]);
}
