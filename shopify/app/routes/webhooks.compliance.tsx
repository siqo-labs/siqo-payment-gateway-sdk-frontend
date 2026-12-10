import type { ActionFunctionArgs } from "react-router";
import { verifiedWebhook } from "../shopify.server";
import { deleteShopData } from "../siqo/shops.server";

const SHOP_REDACT = "shop/redact";

export const action = async ({ request }: ActionFunctionArgs) => {
  const webhook = await verifiedWebhook(request);
  if (!webhook) {
    return new Response(null, { status: 401 });
  }
  if (webhook.topic === SHOP_REDACT) {
    await deleteShopData(webhook.shop);
  }
  return new Response(null, { status: 200 });
};
