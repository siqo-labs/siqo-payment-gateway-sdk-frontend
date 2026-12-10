export interface PaymentItemInput {
  name: string;
  description?: string | null;
  price: number;
}

export interface PaymentItem extends PaymentItemInput {
  id: string;
}

export interface CreatePaymentParams {
  network: string;
  symbol: string;
  amount?: number | null;
  fiatAmount?: number | null;
  fiatCurrency?: string | null;
  organizationWalletId?: string | null;
  externalOrderId?: string | null;
  successRedirectUrl?: string | null;
  failureRedirectUrl?: string | null;
  metadata?: string | null;
  remark?: string | null;
  items?: PaymentItemInput[] | null;
}

export interface PaymentCreated {
  paymentId: string;
  depositAddress: string;
  amount: number;
  fiatAmount: number | null;
  fiatCurrency: string | null;
  fiatExchangeRate: number | null;
  network: string;
  symbol: string;
  decimals: number;
  status: number;
  expiresAt: string;
  expiresInSeconds: number;
  paymentPageUrl: string;
  externalOrderId: string | null;
  createdAt: string;
}

export interface Payment {
  id: string;
  externalOrderId: string | null;
  organizationWalletId: string;
  requestedAmount: number;
  receivedAmount: number | null;
  exchangeRate: number | null;
  fiatAmount: number | null;
  fiatCurrency: string | null;
  fiatExchangeRate: number | null;
  status: number;
  failureReason: number | null;
  paymentMethod: number | null;
  paymentSource: number | null;
  depositAddress: string;
  network: string;
  symbol: string;
  decimals: number;
  expiresAt: string;
  confirmedAt: string | null;
  settledAt: string | null;
  cancelledAt: string | null;
  platformFeeAmount: number | null;
  platformFeePercentage: number | null;
  netSettlementAmount: number | null;
  transactionId: string | null;
  paymentPageUrl: string;
  successRedirectUrl: string | null;
  failureRedirectUrl: string | null;
  metadata: string | null;
  remark: string | null;
  items: PaymentItem[];
  createdBy: string;
  createdTime: string;
}

export interface ListPaymentsFilter {
  pageSize?: number;
  cursor?: string;
  page?: number;
  fromDate?: string;
  toDate?: string;
  statuses?: number[];
  organizationWalletId?: string;
  paymentMethod?: number;
  externalOrderId?: string;
  paymentIds?: string[];
  symbols?: string[];
  symbolId?: number;
  minAmount?: number;
  maxAmount?: number;
  search?: string;
  view?: "orders" | "settlements" | "disputes";
}

export interface PaymentList {
  data: Payment[];
  nextCursor: string | null;
  totalCount: number | null;
}

export interface RateParams {
  fiatAmount: number;
  fiatCurrency: string;
  network: string;
  symbol: string;
}

export interface Rate {
  fiatCurrency: string;
  fiatAmount: number;
  network: string;
  symbol: string;
  decimals: number;
  cryptoAmount: number;
  fiatExchangeRate: number;
  asOf: string;
}

export interface Asset {
  id: number;
  network: string;
  symbol: string;
  decimals: number;
  tokenContractAddress: string | null;
  chainId: number | null;
}

export interface Wallet {
  id: string;
  walletGroupId: string;
  isDefault: boolean;
  status: number;
  createdBy: string;
  createdTime: string;
}

export type WebhookEventType =
  | "payment.processing"
  | "payment.completed"
  | "payment.partial"
  | "payment.failed"
  | "payment.expired"
  | "payment.rejected"
  | "payment.verification_failed"
  | "payment.cancelled";

export interface WebhookPayment {
  paymentId: string;
  externalOrderId: string | null;
  status: number;
  failureReason: string | null;
  requestedAmount: number;
  receivedAmount: number | null;
  exchangeRate: number | null;
  netSettlementAmount: number | null;
  transactionId: string | null;
  network: string;
  symbol: string;
  depositAddress: string;
  confirmedAt: string | null;
  createdAt: string;
  metadata: string | null;
  paymentMethod: "crypto" | "direct_transfer" | null;
}

export interface WebhookEvent {
  eventId: string;
  eventType: WebhookEventType;
  createdAt: number;
  data: WebhookPayment;
}

export interface RequestLog {
  method: string;
  path: string;
  status: number;
  durationMs: number;
  attempt: number;
}

export interface ClientOptions {
  apiKey: string;
  apiSecret: string;
  environment?: "sandbox" | "production";
  baseUrl?: string;
  timeout?: number;
  maxRetries?: number;
  appInfo?: string;
  logger?: (entry: RequestLog) => void;
}
