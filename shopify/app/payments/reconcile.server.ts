import { findShop, modeFor } from "../siqo/shops.server";
import { siqoClient } from "../siqo/client.server";
import { closeRefund, openRefunds, openSessions, pruneEvents } from "./sessions.server";
import { PaymentsApi } from "./shopify-payments.server";
import { sync } from "./sync.server";

export const REFUND_MESSAGE = "SIQO does not support refunds through Shopify yet. Refund this payment in SIQO Business.";

export interface ReconcileResult {
  payments: number;
  refunds: number;
  failures: number;
}

export async function reconcile(): Promise<ReconcileResult> {
  const result: ReconcileResult = { payments: 0, refunds: 0, failures: 0 };
  for (const session of await openSessions()) {
    try {
      const shop = await findShop(session.shop);
      const client = shop ? siqoClient(shop, modeFor(session.test)) : null;
      if (client && session.siqoPaymentId) {
        await sync(session, await client.payments.retrieve(session.siqoPaymentId));
        result.payments++;
      }
    } catch (error) {
      result.failures++;
      console.warn(`Reconcile skipped payment session ${session.id}: ${(error as Error).message}`);
    }
  }
  for (const refund of await openRefunds()) {
    try {
      await (await PaymentsApi.forShop(refund.shop)).rejectRefund(refund.gid, REFUND_MESSAGE);
      await closeRefund(refund.id);
      result.refunds++;
    } catch (error) {
      result.failures++;
      console.warn(`Reconcile skipped refund session ${refund.id}: ${(error as Error).message}`);
    }
  }
  await pruneEvents();
  return result;
}
