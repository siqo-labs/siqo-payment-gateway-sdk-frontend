import type { ReactNode } from "react";
import { buyerCopy } from "./buyer-copy";

interface BuyerPageProps {
  locale: string;
  heading: string;
  introduction?: string;
  test: boolean;
  children: ReactNode;
}

export function BuyerPage({ locale, heading, introduction, test, children }: BuyerPageProps) {
  const copy = buyerCopy(locale);
  return (
    <div className="buyer-page">
      <header className="buyer-heading">
        <div className="buyer-brand">
          <img src="/siqo-logo.svg" alt="SIQO" width="96" height="25" />
          <span>{copy.checkout}</span>
          {test && <span className="buyer-mode" title={copy.noRealFunds}>{copy.testMode}</span>}
        </div>
        <h1>{heading}</h1>
        {introduction && <p>{introduction}</p>}
      </header>
      {children}
      <p className="buyer-powered">{copy.poweredBy} <img src="/siqo-logo.svg" alt="SIQO" width="64" height="17" /></p>
    </div>
  );
}

interface OrderSummaryProps {
  locale: string;
  amount: string;
  currency: string;
  children?: ReactNode;
}

export function OrderSummary({ locale, amount, currency, children }: OrderSummaryProps) {
  const copy = buyerCopy(locale);
  return (
    <aside className="buyer-panel buyer-summary" aria-labelledby="summary-title">
      <h2 id="summary-title">{copy.summary}</h2>
      <dl className="buyer-total">
        <dt>{copy.orderTotal}</dt>
        <dd><bdi>{amount}</bdi> <span>{currency}</span></dd>
      </dl>
      {children}
    </aside>
  );
}
