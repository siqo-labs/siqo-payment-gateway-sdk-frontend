import type { PaymentSession } from "@prisma/client";
import { PaymentStatus, type Payment } from "@siqo-labs/siqo-payment-gateway";
import { PaymentsApi } from "./shopify-payments.server";
import { isFinal, recordState, State } from "./sessions.server";

const PENDING_HOURS = 24;

const RESOLVE: number[] = [PaymentStatus.Completed, PaymentStatus.Overpaid];
const PEND: number[] = [PaymentStatus.Processing, PaymentStatus.Underpaid];

const REJECT_MESSAGES: Record<number, string> = {
  [PaymentStatus.Expired]: "The SIQO payment window closed with nothing received.",
  [PaymentStatus.Cancelled]: "The SIQO payment was cancelled.",
  [PaymentStatus.Failed]: "The SIQO payment failed.",
  [PaymentStatus.VerificationFailed]: "The customer failed SIQO verification too many times.",
  [PaymentStatus.Rejected]: "The customer declined the payment in the SIQO app.",
  [PaymentStatus.UnderpaidExpired]: "The SIQO payment window closed after a partial payment. Review and refund the received funds in SIQO Business.",
};

export function externalOrderIdPrefix(session: PaymentSession): string {
  return `shopify-${session.token}-`;
}

export function mismatch(session: PaymentSession, payment: Payment): string | null {
  if (!payment.externalOrderId?.startsWith(externalOrderIdPrefix(session))) {
    return `externalOrderId ${payment.externalOrderId} does not belong to this session`;
  }
  if ((payment.fiatCurrency ?? "").toUpperCase() !== session.currency.toUpperCase()) {
    return `currency ${payment.fiatCurrency} does not match ${session.currency}`;
  }
  if (Number(payment.fiatAmount) !== Number(session.amount)) {
    return `amount ${payment.fiatAmount} does not match ${session.amount}`;
  }
  return null;
}

export async function sync(session: PaymentSession, payment: Payment): Promise<string | null> {
  if (isFinal(session)) {
    return session.redirectUrl;
  }
  const problem = mismatch(session, payment);
  if (problem !== null) {
    console.warn(`SIQO payment ${payment.id} ignored: ${problem}.`);
    return null;
  }
  const isCurrent = payment.id === session.siqoPaymentId;
  const api = await PaymentsApi.forShop(session.shop);

  if (RESOLVE.includes(payment.status)) {
    return (await recordState(session.id, State.Resolved, await api.resolve(session.gid))).redirectUrl;
  }
  if (!isCurrent) {
    return null;
  }
  if (PEND.includes(payment.status)) {
    if (session.state === State.Pending) {
      return session.redirectUrl;
    }
    const expiresAt = new Date(Date.now() + PENDING_HOURS * 60 * 60 * 1000);
    return (await recordState(session.id, State.Pending, await api.pending(session.gid, expiresAt))).redirectUrl;
  }
  const message = REJECT_MESSAGES[payment.status];
  if (message === undefined) {
    return null;
  }
  return (await recordState(session.id, State.Rejected, await api.reject(session.gid, message))).redirectUrl;
}
