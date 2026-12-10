import { createHmac, timingSafeEqual } from "node:crypto";
import { ConfigurationError, SignatureVerificationError } from "./errors.js";
import type { WebhookEvent } from "./types.js";

export const DEFAULT_WEBHOOK_TOLERANCE_SECONDS = 300;

type Headers = Record<string, string | string[] | undefined> | { get(name: string): string | null };

function header(headers: Headers, name: string): string {
  if (typeof (headers as { get?: unknown }).get === "function") {
    return (headers as { get(name: string): string | null }).get(name) ?? "";
  }
  for (const [key, value] of Object.entries(headers as Record<string, string | string[] | undefined>)) {
    if (key.toLowerCase() === name) {
      return (Array.isArray(value) ? value[0] : value) ?? "";
    }
  }
  return "";
}

export const Webhook = {
  constructEvent(
    rawBody: string | Uint8Array,
    headers: Headers,
    webhookSecret: string,
    toleranceSeconds = DEFAULT_WEBHOOK_TOLERANCE_SECONDS,
  ): WebhookEvent {
    if (!webhookSecret) {
      throw new ConfigurationError("webhookSecret is required.");
    }
    const body = typeof rawBody === "string" ? rawBody : Buffer.from(rawBody).toString("utf8");
    const timestamp = header(headers, "x-webhook-timestamp");
    const signature = header(headers, "x-webhook-signature-v2").toLowerCase();

    if (!timestamp || !signature) {
      throw new SignatureVerificationError("Missing X-Webhook-Timestamp or X-Webhook-Signature-V2 header.");
    }
    if (!/^\d+$/.test(timestamp)) {
      throw new SignatureVerificationError("X-Webhook-Timestamp is not a Unix timestamp.");
    }
    if (Math.abs(Math.floor(Date.now() / 1000) - Number(timestamp)) > toleranceSeconds) {
      throw new SignatureVerificationError("Webhook timestamp is outside the tolerance window.");
    }
    const expected = createHmac("sha256", webhookSecret).update(`${timestamp}.${body}`, "utf8").digest("hex");
    if (expected.length !== signature.length || !timingSafeEqual(Buffer.from(expected), Buffer.from(signature))) {
      throw new SignatureVerificationError("Webhook signature does not match.");
    }

    let event: WebhookEvent;
    try {
      event = JSON.parse(body) as WebhookEvent;
    } catch {
      throw new SignatureVerificationError("Webhook body is not JSON.");
    }
    if (!event || !event.eventId || !event.eventType || !event.data) {
      throw new SignatureVerificationError("Webhook body is not a SIQO event.");
    }
    return event;
  },
};
