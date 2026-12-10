import type { PaymentSession, Shop } from "@prisma/client";
import { PaymentStatus, SiqoError, type SiqoClient } from "@siqo-labs/siqo-payment-gateway";
import { appUrlFor } from "../shopify.server";
import type { AssetOption } from "../siqo/assets.server";
import { recordAttempt } from "./sessions.server";
import { externalOrderIdPrefix, mismatch } from "./sync.server";

const REMARK_LENGTH = 64;

export async function startPayment(client: SiqoClient, shop: Shop, session: PaymentSession, asset: AssetOption): Promise<string> {
  const reusable = await reusableUrl(client, session, asset);
  if (reusable !== null) {
    return reusable;
  }
  await cancelPrevious(client, session);

  const attempt = session.attempt + 1;
  const externalOrderId = externalOrderIdPrefix(session) + attempt;
  const payment = await client.payments.create(
    {
      fiatAmount: Number(session.amount),
      fiatCurrency: session.currency,
      network: asset.network,
      symbol: asset.symbol,
      externalOrderId,
      successRedirectUrl: appUrlFor(`/pay/${session.token}/return`),
      failureRedirectUrl: session.cancelUrl,
      remark: `Shopify ${shop.shop}`.slice(0, REMARK_LENGTH),
      metadata: JSON.stringify({ shop: shop.shop, paymentSessionId: session.id }),
    },
    `${externalOrderId}-create`,
  );
  await recordAttempt(session.id, attempt, asset.value, payment.paymentId, payment.paymentPageUrl);
  return payment.paymentPageUrl;
}

async function reusableUrl(client: SiqoClient, session: PaymentSession, asset: AssetOption): Promise<string | null> {
  if (!session.siqoPaymentId || !session.paymentPageUrl || session.asset !== asset.value) {
    return null;
  }
  const payment = await client.payments.retrieve(session.siqoPaymentId);
  const open = payment.status === PaymentStatus.Pending && Date.parse(payment.expiresAt) > Date.now();
  return open && mismatch(session, payment) === null ? session.paymentPageUrl : null;
}

async function cancelPrevious(client: SiqoClient, session: PaymentSession): Promise<void> {
  if (!session.siqoPaymentId) {
    return;
  }
  try {
    await client.payments.cancel(session.siqoPaymentId, `${session.siqoPaymentId}-cancel`);
  } catch (error) {
    if (!(error instanceof SiqoError)) {
      throw error;
    }
  }
}
