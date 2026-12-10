# SIQO Payment Gateway Node.js SDK

Official TypeScript and JavaScript client for the SIQO Payment Gateway merchant API. No runtime dependencies. Node.js 18+. Works with ES modules and CommonJS.

Not on npm yet. Add it from this repository, as the Shopify app does:

```json
"dependencies": { "@siqo-labs/siqo-payment-gateway": "file:./sdk/typescript" }
```

## Create a payment

```ts
import { SiqoClient } from "@siqo-labs/siqo-payment-gateway";

const siqo = new SiqoClient({
  apiKey: process.env.SIQO_API_KEY!,
  apiSecret: process.env.SIQO_API_SECRET!,
  environment: "sandbox",
});

const payment = await siqo.payments.create(
  {
    fiatAmount: 100,
    fiatCurrency: "MYR",
    network: "TRX",
    symbol: "USDT",
    externalOrderId: "order-1001",
    successRedirectUrl: "https://shop.example.com/orders/1001/thanks",
    failureRedirectUrl: "https://shop.example.com/cart",
  },
  "order-1001-create",
);

redirect(payment.paymentPageUrl);
```

## Verify a webhook

Pass the raw request body, not parsed JSON.

```ts
import express from "express";
import { Webhook, SignatureVerificationError } from "@siqo-labs/siqo-payment-gateway";

app.post("/webhooks/siqo", express.raw({ type: "application/json" }), (req, res) => {
  try {
    const event = Webhook.constructEvent(req.body, req.headers, process.env.SIQO_WEBHOOK_SECRET!);
    res.sendStatus(200);
  } catch (error) {
    if (error instanceof SignatureVerificationError) return res.sendStatus(401);
    throw error;
  }
});
```

After verifying, skip events whose `eventId` you have already handled, then call `siqo.payments.retrieve(event.data.paymentId)` before changing the order.

## Methods

| Call | API |
|---|---|
| `payments.create(params, idempotencyKey?)` | `POST Payments/Create` |
| `payments.cancel(id, idempotencyKey?)` | `POST Payments/Cancel` |
| `payments.retrieve(id)` | `GET Payments/GetById` |
| `payments.retrieveByExternalOrderId(ref)` | `GET Payments/GetByExternalOrderId` |
| `payments.list(filter)` | `GET Payments/GetAll` |
| `payments.getRate(params)` | `GET Payments/GetRate` |
| `payments.supportedFiatCurrencies()` | `GET Payments/GetSupportedFiatCurrencies` |
| `assets.listActive()` | `GET GatewaySymbols/GetActive` |
| `wallets.list()` / `wallets.retrieve(id)` | `GET OrganizationWallets/*` |

Errors extend `SiqoError`. Use `error.code` (`PG1xxx`) to handle individual error cases.

## Build

```bash
npm ci && npm run build
```
