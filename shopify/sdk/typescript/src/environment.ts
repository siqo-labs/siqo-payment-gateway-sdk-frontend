import { ConfigurationError } from "./errors.js";

export type Environment = "sandbox" | "production";

const BASE_URLS: Record<Environment, string> = {
  sandbox: "https://paymentgateway-sandbox.siqo-stg.space",
  production: "https://paymentgateway.siqo.com",
};

const LOCAL_HOSTS = ["localhost", "127.0.0.1"];

export function resolveBaseUrl(environment: string, override?: string): string {
  if (!(environment in BASE_URLS)) {
    throw new ConfigurationError(`Unknown environment "${environment}". Use "sandbox" or "production".`);
  }
  if (!override) {
    return BASE_URLS[environment as Environment];
  }
  const url = new URL(override);
  const local = url.protocol === "http:" && LOCAL_HOSTS.includes(url.hostname);
  if (url.protocol !== "https:" && !local) {
    throw new ConfigurationError("baseUrl must use https (http is allowed only for localhost).");
  }
  return override.replace(/\/+$/, "");
}
