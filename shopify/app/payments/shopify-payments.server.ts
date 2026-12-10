import { API_VERSION, offlineAccessToken } from "../shopify.server";

const NEXT_ACTION = `nextAction { action context { ... on PaymentSessionActionsRedirect { redirectUrl } } }`;

const MUTATIONS = {
  resolve: `mutation Resolve($id: ID!) { paymentSessionResolve(id: $id) { paymentSession { ${NEXT_ACTION} } userErrors { field message } } }`,
  reject: `mutation Reject($id: ID!, $reason: PaymentSessionRejectionReasonInput!) { paymentSessionReject(id: $id, reason: $reason) { paymentSession { ${NEXT_ACTION} } userErrors { field message } } }`,
  pending: `mutation Pending($id: ID!, $pendingExpiresAt: DateTime!, $reason: PaymentSessionStatePendingReason!) { paymentSessionPending(id: $id, pendingExpiresAt: $pendingExpiresAt, reason: $reason) { paymentSession { ${NEXT_ACTION} } userErrors { field message } } }`,
  refundReject: `mutation RefundReject($id: ID!, $reason: RefundSessionRejectionReasonInput!) { refundSessionReject(id: $id, reason: $reason) { refundSession { id } userErrors { field message } } }`,
  configure: `mutation Configure($externalHandle: String, $ready: Boolean!) { paymentsAppConfigure(externalHandle: $externalHandle, ready: $ready) { paymentsAppConfiguration { ready } userErrors { field message } } }`,
};

const REJECTION_CODE = "PROCESSING_ERROR";
const PENDING_REASON = "PARTNER_ACTION_REQUIRED";

interface MutationResult {
  paymentSession?: { nextAction?: { context?: { redirectUrl?: string } } | null } | null;
  userErrors: { field?: string[]; message: string }[];
}

export class PaymentsApi {
  private constructor(private readonly shop: string, private readonly accessToken: string) {}

  static async forShop(shop: string): Promise<PaymentsApi> {
    const accessToken = await offlineAccessToken(shop);
    if (!accessToken) {
      throw new Error(`No offline access token for ${shop}.`);
    }
    return new PaymentsApi(shop, accessToken);
  }

  resolve(gid: string): Promise<string | null> {
    return this.sessionMutation("paymentSessionResolve", MUTATIONS.resolve, { id: gid });
  }

  reject(gid: string, merchantMessage: string): Promise<string | null> {
    return this.sessionMutation("paymentSessionReject", MUTATIONS.reject, { id: gid, reason: { code: REJECTION_CODE, merchantMessage } });
  }

  pending(gid: string, pendingExpiresAt: Date): Promise<string | null> {
    return this.sessionMutation("paymentSessionPending", MUTATIONS.pending, { id: gid, pendingExpiresAt: pendingExpiresAt.toISOString(), reason: PENDING_REASON });
  }

  async rejectRefund(gid: string, merchantMessage: string): Promise<void> {
    await this.mutate("refundSessionReject", MUTATIONS.refundReject, { id: gid, reason: { code: REJECTION_CODE, merchantMessage } });
  }

  async configure(externalHandle: string, ready: boolean): Promise<void> {
    await this.mutate("paymentsAppConfigure", MUTATIONS.configure, { externalHandle, ready });
  }

  private async sessionMutation(name: string, query: string, variables: Record<string, unknown>): Promise<string | null> {
    const result = await this.mutate(name, query, variables);
    return result.paymentSession?.nextAction?.context?.redirectUrl ?? null;
  }

  private async mutate(name: string, query: string, variables: Record<string, unknown>): Promise<MutationResult> {
    const response = await fetch(`https://${this.shop}/payments_apps/api/${API_VERSION}/graphql.json`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Shopify-Access-Token": this.accessToken },
      body: JSON.stringify({ query, variables }),
    });
    if (!response.ok) {
      throw new Error(`Shopify ${name} returned HTTP ${response.status}.`);
    }
    const body = (await response.json()) as { data?: Record<string, MutationResult>; errors?: { message: string }[] };
    const result = body.data?.[name];
    const errors = [...(body.errors ?? []), ...(result?.userErrors ?? [])];
    if (!result || errors.length > 0) {
      throw new Error(`Shopify ${name} failed: ${errors.map((error) => error.message).join("; ") || "no data"}.`);
    }
    return result;
  }
}
