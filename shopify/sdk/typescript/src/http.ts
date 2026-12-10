import { randomUUID } from "node:crypto";
import { ApiError, AuthenticationError, IdempotencyError, NetworkError, SiqoError, TimeoutError } from "./errors.js";
import { signRequest } from "./signing.js";
import type { RequestLog } from "./types.js";

export const VERSION = "0.1.0";

const IDEMPOTENCY_CODES = ["PG1037", "PG1038", "PG1039"];
const RETRYABLE_CODES = ["PG1039"];
const RETRYABLE_HTTP = [429, 502, 503, 504];
const BASE_BACKOFF_SECONDS = 0.5;
const MAX_BACKOFF_SECONDS = 8;
const JITTER = 0.25;

export type Query = Record<string, string | number | boolean | null | undefined | Array<string | number>>;

export interface RequestorConfig {
  apiKey: string;
  apiSecret: string;
  baseUrl: string;
  timeout: number;
  maxRetries: number;
  appInfo?: string;
  logger?: (entry: RequestLog) => void;
}

export interface Envelope<T> {
  result: T;
  pagination: { nextCursor?: string | null; totalCount?: number | null } | null;
}

export class Requestor {
  constructor(private readonly config: RequestorConfig) {}

  async request<T>(method: "GET" | "POST", path: string, query: Query = {}, body?: unknown, idempotencyKey?: string): Promise<Envelope<T>> {
    const queryString = buildQuery(query);
    const payload = body === undefined ? "" : JSON.stringify(body);
    const canRetry = method === "GET" || idempotencyKey !== undefined;

    for (let attempt = 0; ; attempt++) {
      try {
        return await this.send<T>(method, path, queryString, payload, idempotencyKey, attempt);
      } catch (error) {
        if (!canRetry || attempt >= this.config.maxRetries || !isRetryable(error)) {
          throw error;
        }
        await sleep(backoff(attempt));
      }
    }
  }

  private async send<T>(method: string, path: string, query: string, body: string, idempotencyKey: string | undefined, attempt: number): Promise<Envelope<T>> {
    const timestamp = String(Date.now());
    const headers: Record<string, string> = {
      "X-API-Key": this.config.apiKey,
      "X-Timestamp": timestamp,
      "X-Signature": signRequest(this.config.apiSecret, timestamp, method, path, query, body),
      Accept: "application/json",
      "User-Agent": this.userAgent(),
    };
    if (body !== "") {
      headers["Content-Type"] = "application/json";
    }
    if (idempotencyKey !== undefined) {
      headers["Idempotency-Key"] = idempotencyKey;
    }

    const started = Date.now();
    const { status, text } = await this.fetch(this.config.baseUrl + path + query, { method, headers, body: body === "" ? undefined : body });
    this.config.logger?.({ method, path, status, durationMs: Date.now() - started, attempt });
    return decode<T>(status, text);
  }

  private async fetch(url: string, init: RequestInit): Promise<{ status: number; text: string }> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.config.timeout * 1000);
    try {
      const response = await fetch(url, { ...init, signal: controller.signal, redirect: "error" });
      return { status: response.status, text: await response.text() };
    } catch (error) {
      if (controller.signal.aborted) {
        throw new TimeoutError("Request to SIQO timed out.");
      }
      throw new NetworkError(`Could not reach SIQO: ${(error as Error).message}`);
    } finally {
      clearTimeout(timer);
    }
  }

  private userAgent(): string {
    const agent = `siqo-payment-gateway-node/${VERSION} Node/${process.versions.node}`;
    return this.config.appInfo ? `${agent} (+app: ${this.config.appInfo})` : agent;
  }
}

function decode<T>(status: number, text: string): Envelope<T> {
  let envelope: { isSuccess?: boolean; error?: { statusCode?: string | null; errorMessage?: string | null } | null; result?: T; pagination?: Envelope<T>["pagination"] } | null = null;
  try {
    envelope = JSON.parse(text);
  } catch {
    envelope = null;
  }
  const code = envelope?.error?.statusCode ?? "";
  const message = envelope?.error?.errorMessage ?? "";

  if (status === 401) {
    throw new AuthenticationError(message || "Authentication failed.", "401", 401);
  }
  if (envelope === null || typeof envelope !== "object" || status >= 300) {
    throw new ApiError(`SIQO returned HTTP ${status}.`, String(status), status);
  }
  if (envelope.isSuccess !== true) {
    const ErrorClass = IDEMPOTENCY_CODES.includes(code) ? IdempotencyError : ApiError;
    throw new ErrorClass(message || "SIQO rejected the request.", code, status);
  }
  return { result: envelope.result as T, pagination: envelope.pagination ?? null };
}

function isRetryable(error: unknown): boolean {
  if (error instanceof NetworkError) {
    return true;
  }
  return error instanceof SiqoError && (RETRYABLE_CODES.includes(error.code) || RETRYABLE_HTTP.includes(error.httpStatus ?? 0));
}

function backoff(attempt: number): number {
  const delay = Math.min(BASE_BACKOFF_SECONDS * 2 ** attempt, MAX_BACKOFF_SECONDS);
  return delay * (1 + JITTER * (Math.random() * 2 - 1));
}

function sleep(seconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, seconds * 1000));
}

export function buildQuery(query: Query): string {
  const pairs: string[] = [];
  for (const [key, value] of Object.entries(query)) {
    const items = Array.isArray(value) ? value : [value];
    for (const item of items) {
      if (item === null || item === undefined) {
        continue;
      }
      pairs.push(`${encodeRfc3986(key)}=${encodeRfc3986(String(item))}`);
    }
  }
  return pairs.length === 0 ? "" : `?${pairs.join("&")}`;
}

function encodeRfc3986(value: string): string {
  return encodeURIComponent(value).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
}

export function newIdempotencyKey(): string {
  return randomUUID();
}
