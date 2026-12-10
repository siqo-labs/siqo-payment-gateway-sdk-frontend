import { timingSafeEqual } from "node:crypto";
import type { ActionFunctionArgs } from "react-router";
import { env } from "../env.server";
import { reconcile } from "../payments/reconcile.server";

function authorized(request: Request): boolean {
  const expected = Buffer.from(`Bearer ${env("RECONCILE_TOKEN")}`);
  const given = Buffer.from(request.headers.get("Authorization") ?? "");
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export const action = async ({ request }: ActionFunctionArgs) => {
  if (!authorized(request)) {
    return new Response(null, { status: 401 });
  }
  return Response.json(await reconcile());
};
