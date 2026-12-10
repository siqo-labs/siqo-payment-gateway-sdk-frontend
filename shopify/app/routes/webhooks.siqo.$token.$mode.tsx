import { SignatureVerificationError, Webhook } from "@siqo-labs/siqo-payment-gateway";
import type { ActionFunctionArgs } from "react-router";
import { findBySiqoPayment, forgetEvent, rememberEvent } from "../payments/sessions.server";
import { sync } from "../payments/sync.server";
import { siqoClient } from "../siqo/client.server";
import { credentials, findShopByWebhookToken, isMode } from "../siqo/shops.server";

function reply(status: number, message: string): Response {
  return Response.json({ message }, { status });
}

export const action = async ({ request, params }: ActionFunctionArgs) => {
  const shop = params.token ? await findShopByWebhookToken(params.token) : null;
  const mode = params.mode ?? "";
  const secret = shop && isMode(mode) ? credentials(shop, mode)?.webhookSecret : undefined;
  const client = shop && isMode(mode) ? siqoClient(shop, mode) : null;
  if (!shop || !secret || !client) {
    return reply(404, "not configured");
  }

  let event;
  try {
    event = Webhook.constructEvent(await request.text(), request.headers, secret);
  } catch (error) {
    if (error instanceof SignatureVerificationError) {
      return reply(401, "invalid signature");
    }
    throw error;
  }

  const session = await findBySiqoPayment(shop.shop, event.data.paymentId);
  if (!session) {
    return reply(200, "ignored");
  }
  if (!(await rememberEvent(event.eventId))) {
    return reply(200, "duplicate");
  }
  try {
    await sync(session, await client.payments.retrieve(event.data.paymentId));
  } catch (error) {
    await forgetEvent(event.eventId);
    console.error(`Webhook ${event.eventId} failed, SIQO will retry: ${(error as Error).message}`);
    return reply(503, "retry later");
  }
  return reply(200, "ok");
};
