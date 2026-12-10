import { Assets } from "./assets.js";
import { resolveBaseUrl, type Environment } from "./environment.js";
import { ConfigurationError } from "./errors.js";
import { Requestor } from "./http.js";
import { Payments } from "./payments.js";
import type { ClientOptions } from "./types.js";
import { Wallets } from "./wallets.js";

const DEFAULT_TIMEOUT_SECONDS = 30;
const DEFAULT_MAX_RETRIES = 2;

export class SiqoClient {
  readonly payments: Payments;
  readonly assets: Assets;
  readonly wallets: Wallets;
  readonly environment: Environment;

  constructor(options: ClientOptions) {
    if (!options.apiKey || !options.apiSecret) {
      throw new ConfigurationError("apiKey and apiSecret are required.");
    }
    this.environment = options.environment ?? "sandbox";
    const requestor = new Requestor({
      apiKey: options.apiKey,
      apiSecret: options.apiSecret,
      baseUrl: resolveBaseUrl(this.environment, options.baseUrl),
      timeout: options.timeout ?? DEFAULT_TIMEOUT_SECONDS,
      maxRetries: Math.max(0, options.maxRetries ?? DEFAULT_MAX_RETRIES),
      appInfo: options.appInfo,
      logger: options.logger,
    });
    this.payments = new Payments(requestor);
    this.assets = new Assets(requestor);
    this.wallets = new Wallets(requestor);
  }
}
