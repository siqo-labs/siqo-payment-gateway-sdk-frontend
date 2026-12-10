import type { Requestor } from "./http.js";
import type { Wallet } from "./types.js";

const BASE = "/api/v1/OrganizationWallets/";

export class Wallets {
  constructor(private readonly requestor: Requestor) {}

  async list(): Promise<Wallet[]> {
    return (await this.requestor.request<Wallet[] | null>("GET", BASE + "GetAll")).result ?? [];
  }

  async retrieve(id: string): Promise<Wallet> {
    return (await this.requestor.request<Wallet>("GET", BASE + "GetById", { id })).result;
  }
}
