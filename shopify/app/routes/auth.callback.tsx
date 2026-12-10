import type { LoaderFunctionArgs } from "react-router";
import { signIn } from "../admin.server";
import { sessionStorage, shopify } from "../shopify.server";
import { ensureShop } from "../siqo/shops.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session, headers } = await shopify.auth.callback<Headers>({ rawRequest: request });
  await sessionStorage.storeSession(session);
  await ensureShop(session.shop);
  return signIn(session.shop, new Headers(headers));
};
