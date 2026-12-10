import { SiqoError } from "@siqo-labs/siqo-payment-gateway";
import { Form, redirect, useActionData, useLoaderData, useNavigation, type ActionFunctionArgs, type LoaderFunctionArgs } from "react-router";
import { buyerCopy } from "../payments/buyer-copy";
import { BuyerPage, OrderSummary } from "../payments/buyer-page";
import { buyerContext } from "../payments/buyer.server";
import { startPayment } from "../payments/checkout.server";
import { isFinal } from "../payments/sessions.server";
import { activeAssets, allowedOptions } from "../siqo/assets.server";
import { allowedAssets, modeFor } from "../siqo/shops.server";

const PAYMENT_FORM_ID = "buyer-payment";

async function options(token: string | undefined) {
  const context = await buyerContext(token);
  const active = await activeAssets(context.client, `${context.shop.shop}:${modeFor(context.session.test)}`).catch(() => []);
  return { ...context, options: allowedOptions(active, allowedAssets(context.shop)) };
}

export const loader = async ({ params }: LoaderFunctionArgs) => {
  const { session, options: choices } = await options(params.token);
  if (isFinal(session) && session.redirectUrl) {
    throw redirect(session.redirectUrl);
  }
  return {
    amount: session.amount,
    currency: session.currency,
    buyerLocale: session.buyerLocale,
    test: session.test,
    cancelUrl: session.cancelUrl,
    selected: session.asset,
    options: choices.map(({ value, label }) => ({ value, label })),
  };
};

export const action = async ({ request, params }: ActionFunctionArgs) => {
  const { session, shop, client, options: choices } = await options(params.token);
  const value = String((await request.formData()).get("asset") ?? "");
  const asset = choices.find((option) => option.value === value);
  if (isFinal(session)) {
    return redirect(`/pay/${params.token}`);
  }
  if (!asset) {
    return { error: "invalidAsset" } as const;
  }
  try {
    return redirect(await startPayment(client, shop, session, asset));
  } catch (error) {
    if (!(error instanceof SiqoError)) {
      throw error;
    }
    return { error: "paymentFailed" } as const;
  }
};

export default function Pay() {
  const data = useLoaderData<typeof loader>();
  const result = useActionData<typeof action>();
  const copy = buyerCopy(data.buyerLocale);
  const busy = useNavigation().state !== "idle";
  const selected = data.options.find(({ value }) => value === data.selected) ?? data.options[0];
  const error = result?.error ? copy[result.error] : null;
  return (
    <BuyerPage locale={data.buyerLocale} heading={copy.payingWith} introduction={copy.chooseAsset} test={data.test}>
      <div className="buyer-grid">
        <section className="buyer-panel" aria-labelledby="payment-title">
          <h2 id="payment-title">{copy.assetChoice}</h2>
          {selected ? (
            <Form method="post" id={PAYMENT_FORM_ID}>
              <label htmlFor="buyer-asset">{copy.assetLabel}</label>
              <select
                key={selected.value}
                id="buyer-asset"
                name="asset"
                defaultValue={selected.value}
                aria-invalid={result?.error === "invalidAsset" || undefined}
                aria-describedby={error ? "buyer-error" : undefined}
                required
              >
                {data.options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
              {error && <p className="buyer-error" id="buyer-error" role="alert">{error}</p>}
            </Form>
          ) : <p className="buyer-error" role="status">{copy.unavailable}</p>}
        </section>
        <OrderSummary locale={data.buyerLocale} amount={data.amount} currency={data.currency}>
          {selected && (
            <>
              <button className="buyer-primary" type="submit" form={PAYMENT_FORM_ID} disabled={busy}>
                {busy ? copy.submitting : copy.continueToSiqo}
              </button>
              <p className="buyer-handoff">{copy.handoff}</p>
              <span className="buyer-live" role="status">{busy ? copy.submitting : ""}</span>
            </>
          )}
          <a className="buyer-secondary" href={data.cancelUrl}>{copy.returnToCheckout}</a>
        </OrderSummary>
      </div>
    </BuyerPage>
  );
}
