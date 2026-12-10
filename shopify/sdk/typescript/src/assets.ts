import type { Requestor } from "./http.js";
import type { Asset } from "./types.js";

export class Assets {
  constructor(private readonly requestor: Requestor) {}

  async listActive(): Promise<Asset[]> {
    return (await this.requestor.request<Asset[] | null>("GET", "/api/v1/GatewaySymbols/GetActive")).result ?? [];
  }
}
