import { useEffect } from "react";
import { Link, redirect, useLoaderData, useRevalidator, type LoaderFunctionArgs } from "react-router";
import { buyerCopy } from "../payments/buyer-copy";
import { BuyerPage, OrderSummary } from "../payments/buyer-page";
import { buyerContext } from "../payments/buyer.server";
import { sync } from "../payments/sync.server";

const REFRESH_MS = 10_000;

export const loader = async ({ params }: LoaderFunctionArgs) => {
  const { session, client } = await buyerContext(params.token);
  if (session.siqoPaymentId) {
    const redirectUrl = await client.payments.retrieve(session.siqoPaymentId)
      .then((payment) => sync(session, payment))
      .catch((error: Error) => {
        console.warn(`Return page could not sync ${session.id}: ${error.message}`);
        return null;
      });
    if (redirectUrl) {
      throw redirect(redirectUrl);
    }
  }
  return {
    amount: session.amount,
    currency: session.currency,
    buyerLocale: session.buyerLocale,
    test: session.test,
  };
};

export default function Waiting() {
  const data = useLoaderData<typeof loader>();
  const copy = buyerCopy(data.buyerLocale);
  const { revalidate, state } = useRevalidator();
  useEffect(() => {
    if (state !== "idle") {
      return;
    }
    const timer = window.setTimeout(() => void revalidate(), REFRESH_MS);
    return () => window.clearTimeout(timer);
  }, [revalidate, state]);

  return (
    <BuyerPage locale={data.buyerLocale} heading={copy.waiting} test={data.test}>
      <div className="buyer-grid">
        <section className="buyer-panel" aria-labelledby="payment-status">
          <h2 id="payment-status">{copy.checkingPayment}</h2>
          <p className="buyer-waiting-help">{copy.checkingHelp}</p>
          <Link className="buyer-secondary" to="." reloadDocument>{copy.checkAgain}</Link>
          <span className="buyer-live" role="status">{state === "loading" ? copy.refreshing : ""}</span>
        </section>
        <OrderSummary locale={data.buyerLocale} amount={data.amount} currency={data.currency} />
      </div>
    </BuyerPage>
  );
}
