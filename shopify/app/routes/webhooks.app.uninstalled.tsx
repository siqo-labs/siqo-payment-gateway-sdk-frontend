import type { ActionFunctionArgs } from "react-router";
import prisma from "../db.server";
import { verifiedWebhook } from "../shopify.server";
import { markReady } from "../siqo/shops.server";

export const action = async ({ request }: ActionFunctionArgs) => {
  const webhook = await verifiedWebhook(request);
  if (!webhook) {
    return new Response(null, { status: 401 });
  }
  await prisma.session.deleteMany({ where: { shop: webhook.shop } });
  await markReady(webhook.shop, false).catch(() => undefined);
  return new Response(null, { status: 200 });
};
