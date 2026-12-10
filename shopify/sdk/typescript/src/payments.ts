import { newIdempotencyKey, Requestor } from "./http.js";
import type { CreatePaymentParams, ListPaymentsFilter, Payment, PaymentCreated, PaymentList, Rate, RateParams } from "./types.js";

const BASE = "/api/v1/Payments/";

export class Payments {
  constructor(private readonly requestor: Requestor) {}

  async create(params: CreatePaymentParams, idempotencyKey: string = newIdempotencyKey()): Promise<PaymentCreated> {
    return (await this.requestor.request<PaymentCreated>("POST", BASE + "Create", {}, params, idempotencyKey)).result;
  }

  async cancel(id: string, idempotencyKey: string = newIdempotencyKey()): Promise<Payment> {
    return (await this.requestor.request<Payment>("POST", BASE + "Cancel", { id }, undefined, idempotencyKey)).result;
  }

  async retrieve(id: string): Promise<Payment> {
    return (await this.requestor.request<Payment>("GET", BASE + "GetById", { id })).result;
  }

  async retrieveByExternalOrderId(externalOrderId: string): Promise<Payment> {
    return (await this.requestor.request<Payment>("GET", BASE + "GetByExternalOrderId", { externalOrderId })).result;
  }

  async list(filter: ListPaymentsFilter = {}): Promise<PaymentList> {
    const response = await this.requestor.request<Payment[] | null>("GET", BASE + "GetAll", { ...filter });
    return {
      data: response.result ?? [],
      nextCursor: response.pagination?.nextCursor ?? null,
      totalCount: response.pagination?.totalCount ?? null,
    };
  }

  async getRate(params: RateParams): Promise<Rate> {
    return (await this.requestor.request<Rate>("GET", BASE + "GetRate", { ...params })).result;
  }

  async supportedFiatCurrencies(): Promise<string[]> {
    return (await this.requestor.request<string[] | null>("GET", BASE + "GetSupportedFiatCurrencies")).result ?? [];
  }
}
