import type { PaymentSession, Shop } from "@prisma/client";
import type { SiqoClient } from "@siqo-labs/siqo-payment-gateway";
import { data } from "react-router";
import { siqoClient } from "../siqo/client.server";
import { findShop, modeFor } from "../siqo/shops.server";
import { findByToken } from "./sessions.server";

export interface BuyerContext {
  session: PaymentSession;
  shop: Shop;
  client: SiqoClient;
}

export async function buyerContext(token: string | undefined): Promise<BuyerContext> {
  const session = token ? await findByToken(token) : null;
  const shop = session ? await findShop(session.shop) : null;
  const client = session && shop ? siqoClient(shop, modeFor(session.test)) : null;
  if (!session || !shop || !client) {
    throw data("This payment link is not valid.", { status: 404 });
  }
  return { session, shop, client };
}
