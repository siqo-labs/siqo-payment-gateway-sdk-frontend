import { createHmac } from "node:crypto";

export function signRequest(apiSecret: string, timestamp: string, method: string, path: string, query: string, body: string): string {
  return createHmac("sha256", apiSecret)
    .update(`${timestamp}${method.toUpperCase()}${path}${query}${body}`, "utf8")
    .digest("base64");
}
