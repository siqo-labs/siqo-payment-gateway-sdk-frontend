import type { ActionFunctionArgs } from "react-router";
import { createRefundSession } from "../payments/sessions.server";
import { installedShop, jsonBody } from "../payments/request.server";

interface RefundRequest {
  id?: string;
  gid?: string;
  payment_id?: string;
  amount?: string;
  currency?: string;
}

export const action = async ({ request }: ActionFunctionArgs) => {
  const shop = await installedShop(request);
  const body = await jsonBody<RefundRequest>(request);
  if (!shop || !body?.id || !body.gid || !body.payment_id || !body.amount || !body.currency) {
    return Response.json({ error: "Invalid refund session request." }, { status: 422 });
  }
  await createRefundSession({ id: body.id, gid: body.gid, shop, paymentId: body.payment_id, amount: body.amount, currency: body.currency });
  return new Response(null, { status: 201 });
};
