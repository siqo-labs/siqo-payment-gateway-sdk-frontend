import type { PaymentSession, RefundSession } from "@prisma/client";
import prisma from "../db.server";
import { randomToken } from "../siqo/crypto.server";
import type { buyerLocale } from "./buyer-copy";

export const State = {
  Open: "open",
  Pending: "pending",
  Resolved: "resolved",
  Rejected: "rejected",
} as const;

export type SessionState = (typeof State)[keyof typeof State];

const OPEN_STATES: string[] = [State.Open, State.Pending];
const TOKEN_BYTES = 16;
const RECONCILE_WINDOW_MS = 2 * 24 * 60 * 60 * 1000;
const EVENT_RETENTION_MS = 7 * 24 * 60 * 60 * 1000;

export interface NewPaymentSession {
  id: string;
  gid: string;
  shop: string;
  amount: string;
  currency: string;
  buyerLocale: ReturnType<typeof buyerLocale>;
  test: boolean;
  cancelUrl: string;
}

export function isFinal(session: PaymentSession): boolean {
  return !OPEN_STATES.includes(session.state);
}

export function createPaymentSession(input: NewPaymentSession): Promise<PaymentSession> {
  return prisma.paymentSession.upsert({
    where: { id: input.id },
    update: {},
    create: { ...input, token: randomToken(TOKEN_BYTES) },
  });
}

export function findByToken(token: string): Promise<PaymentSession | null> {
  return prisma.paymentSession.findUnique({ where: { token } });
}

export function findBySiqoPayment(shop: string, siqoPaymentId: string): Promise<PaymentSession | null> {
  return prisma.paymentSession.findFirst({ where: { shop, siqoPaymentId } });
}

export function recordAttempt(id: string, attempt: number, asset: string, siqoPaymentId: string, paymentPageUrl: string): Promise<PaymentSession> {
  return prisma.paymentSession.update({ where: { id }, data: { attempt, asset, siqoPaymentId, paymentPageUrl } });
}

export function recordState(id: string, state: SessionState, redirectUrl: string | null): Promise<PaymentSession> {
  return prisma.paymentSession.update({ where: { id }, data: { state, redirectUrl } });
}

export function openSessions(): Promise<PaymentSession[]> {
  return prisma.paymentSession.findMany({
    where: { state: { in: OPEN_STATES }, siqoPaymentId: { not: null }, createdAt: { gt: new Date(Date.now() - RECONCILE_WINDOW_MS) } },
    orderBy: { createdAt: "asc" },
  });
}

export function createRefundSession(input: Omit<RefundSession, "state" | "createdAt">): Promise<RefundSession> {
  return prisma.refundSession.upsert({ where: { id: input.id }, update: {}, create: input });
}

export function openRefunds(): Promise<RefundSession[]> {
  return prisma.refundSession.findMany({ where: { state: State.Open } });
}

export function closeRefund(id: string): Promise<RefundSession> {
  return prisma.refundSession.update({ where: { id }, data: { state: State.Rejected } });
}

export async function rememberEvent(eventId: string): Promise<boolean> {
  const created = await prisma.webhookEvent.createMany({ data: [{ id: eventId }] }).catch(() => ({ count: 0 }));
  return created.count === 1;
}

export async function forgetEvent(eventId: string): Promise<void> {
  await prisma.webhookEvent.deleteMany({ where: { id: eventId } });
}

export async function pruneEvents(): Promise<void> {
  await prisma.webhookEvent.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - EVENT_RETENTION_MS) } } });
}
