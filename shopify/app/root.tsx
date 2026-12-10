import type { LinksFunction } from "react-router";
import { Links, Meta, Outlet, Scripts, useMatches } from "react-router";
import { buyerCopy, buyerLocale } from "./payments/buyer-copy";
import buyerStyles from "./payments/buyer.css?url";
import styles from "./styles.css?url";

export const links: LinksFunction = () => [
  { rel: "stylesheet", href: styles },
  { rel: "stylesheet", href: buyerStyles },
];

export default function App() {
  const buyerData = useMatches().map((match) => match.data).find(
    (data): data is { buyerLocale: unknown } =>
      data !== null && typeof data === "object" && "buyerLocale" in data,
  );
  const locale = buyerLocale(buyerData?.buyerLocale);
  return (
    <html lang={locale}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width,initial-scale=1" />
        <meta name="robots" content="noindex" />
        <title>{buyerData ? buyerCopy(locale).documentTitle : "SIQO Payment Gateway"}</title>
        <Meta />
        <Links />
      </head>
      <body className={buyerData ? "buyer-body" : undefined}>
        <main className={buyerData ? "buyer-main" : undefined}>
          <Outlet />
        </main>
        <Scripts />
      </body>
    </html>
  );
}
