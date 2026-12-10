import { createCookieSessionStorage, redirect } from "react-router";
import { env } from "./env.server";
import { offlineAccessToken, shopify } from "./shopify.server";

const SESSION_SECONDS = 8 * 60 * 60;

const cookies = createCookieSessionStorage({
  cookie: {
    name: "siqo_admin",
    httpOnly: true,
    sameSite: "lax",
    secure: true,
    path: "/",
    maxAge: SESSION_SECONDS,
    secrets: [env("SHOPIFY_API_SECRET")],
  },
});

export function requestedShop(request: Request): string | null {
  return shopify.utils.sanitizeShop(new URL(request.url).searchParams.get("shop") ?? "");
}

export async function requireShop(request: Request): Promise<string> {
  const session = await cookies.getSession(request.headers.get("Cookie"));
  const shop = session.get("shop") as string | undefined;
  const requested = requestedShop(request);
  if (shop && (requested === null || requested === shop) && (await offlineAccessToken(shop))) {
    return shop;
  }
  throw redirect(requested ? `/auth?shop=${requested}` : "/auth/login");
}

export async function signIn(shop: string, headers: Headers): Promise<Response> {
  const session = await cookies.getSession();
  session.set("shop", shop);
  headers.append("Set-Cookie", await cookies.commitSession(session));
  headers.set("Location", "/app");
  return new Response(null, { status: 302, headers });
}
