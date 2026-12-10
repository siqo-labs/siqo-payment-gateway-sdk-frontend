import type { ActionFunctionArgs } from "react-router";
import { buyerLocale } from "../payments/buyer-copy";
import { createPaymentSession } from "../payments/sessions.server";
import { installedShop, isHttpsUrl, jsonBody } from "../payments/request.server";
import { appUrlFor } from "../shopify.server";

interface PaymentRequest {
  id?: string;
  gid?: string;
  amount?: string;
  currency?: string;
  test?: boolean;
  customer?: { locale?: unknown };
  payment_method?: { data?: { cancel_url?: string } };
}

export const action = async ({ request }: ActionFunctionArgs) => {
  const shop = await installedShop(request);
  const body = await jsonBody<PaymentRequest>(request);
  const cancelUrl = body?.payment_method?.data?.cancel_url;
  if (!shop || !body?.id || !body.gid || !body.amount || !body.currency || typeof body.test !== "boolean" || !isHttpsUrl(cancelUrl)) {
    return Response.json({ error: "Invalid payment session request." }, { status: 422 });
  }
  const session = await createPaymentSession({
    id: body.id,
    gid: body.gid,
    shop,
    amount: body.amount,
    currency: body.currency,
    buyerLocale: buyerLocale(body.customer?.locale),
    test: body.test,
    cancelUrl,
  });
  return Response.json({ redirect_url: appUrlFor(`/pay/${session.token}`) }, { status: 201 });
};
