# SIQO Payment Gateway for Shopify

For storefront testing, use the [SIQO Test Shop theme](theme/README.md) and [sample catalog](fixtures/README.md) on the designated Shopify development store.

A Shopify offsite payments app. Shopify sends the buyer to this app, the buyer picks a coin and network, and pays on SIQO's hosted page. The app then tells Shopify whether the payment succeeded.

Shopify payments apps run on a server that SIQO hosts. They are not downloadable plugins, and only approved [Payments Partners](https://shopify.dev/docs/apps/build/payments) can publish them.

## How it works

| Step | Route |
|---|---|
| Shopify starts a payment session | `POST /payments/session` returns `redirect_url` |
| Buyer picks a coin and network | `/pay/:token` creates the SIQO payment and redirects to SIQO |
| Buyer returns from SIQO | `/pay/:token/return` checks SIQO, then redirects back to Shopify |
| SIQO confirms the payment | `POST /webhooks/siqo/:token/:mode` verifies the signature and fetches the payment |
| Missed updates | `POST /jobs/reconcile`, every 5 minutes |
| Shopify asks for a refund | `POST /payments/refund` is rejected with a note to refund in SIQO Business |
| Merchant settings | `/app`: SIQO keys, coins, webhook URLs |

Payment results map to Shopify as follows:

| SIQO status | Shopify call |
|---|---|
| Completed, Overpaid | `paymentSessionResolve` |
| Processing, Underpaid | `paymentSessionPending` |
| Expired, Cancelled, Failed, Rejected, Verification failed, Underpaid expired | `paymentSessionReject` |

Test-mode orders use the merchant's Sandbox keys. Live orders use their Production keys.

## Configuration

Copy `.env.example` to `.env`:

| Variable | Value |
|---|---|
| `SHOPIFY_API_KEY`, `SHOPIFY_API_SECRET` | From the Shopify Dev Dashboard |
| `SHOPIFY_APP_URL` | Public https address of this app |
| `DATABASE_URL` | `file:dev.sqlite` locally; a managed database in production |
| `ENCRYPTION_KEY` | 32 random bytes, base64: `openssl rand -base64 32` |
| `RECONCILE_TOKEN` | Long random string for the reconcile job |
| `SIQO_SANDBOX_BASE_URL` | Leave empty unless connecting test-mode orders to SIQO staging. |

In `shopify.app.toml` and `extensions/siqo-offsite/shopify.extension.toml`, replace `https://example.com` with `SHOPIFY_APP_URL`, set `client_id`, and confirm `supported_countries`.

## Run locally

Install the [Shopify CLI](https://shopify.dev/docs/api/shopify-cli), then build the SDK and start the app:

```bash
(cd sdk/typescript && npm ci && npm run build)
npm ci
shopify app dev
```

If Prisma reports a schema engine error when creating a new SQLite database on macOS, initialize the local database file before starting the app. For the example `DATABASE_URL=file:dev.sqlite`, run this from the `shopify` folder.

```bash
test -f prisma/dev.sqlite || sqlite3 prisma/dev.sqlite 'PRAGMA user_version=0;'
```

## Test the buyer flow against SIQO staging

From this directory, build the SDK, install the app dependencies, and generate the Prisma client. Run these setup steps once after a clean checkout.

```bash
(cd sdk/typescript && npm ci && npm run build)
npm ci
npm exec prisma generate
```

Run the local preview with an amount and currency supported by your SIQO staging account.

```bash
npm run staging:local -- MYR 100.00
```

1. Enter your SIQO staging API key and secret when prompted. The terminal hides both values. For an automated run, supply `SIQO_STAGING_API_KEY` and `SIQO_STAGING_API_SECRET` through your environment.
2. Open the buyer URL printed by the command. Choose a network and select **Continue to SIQO**. Finish the transaction using the staging test payment flow.
3. Open the status URL in the terminal or refresh it after completing or cancelling payment. The status is fetched directly from SIQO staging. Record the actual result and press Ctrl+C to close the preview.

The preview creates a local payment session for the existing Shopify app buyer page. It runs on `127.0.0.1:18767` with its own temporary database. Native Shopify checkout, webhooks, and Shopify order status require a Shopify development store with the SIQO payments extension enabled.

## Deploy

```bash
docker build -t siqo-payment-gateway-shopify .
```

Run the build from the `shopify` folder. The image holds this app and the TypeScript SDK.

- **Database.** For production, change `provider` in `prisma/schema.prisma` to `postgresql`, then create a fresh migration.
- **Mutual TLS.** Shopify calls `/payments/*` with a client certificate. The load balancer must verify it against Shopify's CA, listed in [Shopify's payments considerations](https://shopify.dev/docs/apps/build/payments/considerations). The server certificate must come from a trusted CA.
- **Reconcile.** Schedule `curl -X POST -H "Authorization: Bearer $RECONCILE_TOKEN" $SHOPIFY_APP_URL/jobs/reconcile` every 5 minutes.
- **Release.** Push the app and extension configuration with `npm run deploy`.
