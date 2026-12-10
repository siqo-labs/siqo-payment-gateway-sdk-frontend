import type { LoaderFunctionArgs } from "react-router";
import { redirect } from "react-router";
import { requestedShop } from "../admin.server";
import { shopify } from "../shopify.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const shop = requestedShop(request);
  if (!shop) {
    throw redirect("/auth/login");
  }
  return shopify.auth.begin({ shop, callbackPath: "/auth/callback", isOnline: false, rawRequest: request });
};
