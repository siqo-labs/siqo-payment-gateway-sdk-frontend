import { redirect, type LoaderFunctionArgs } from "react-router";
import { requestedShop } from "../admin.server";

export const loader = ({ request }: LoaderFunctionArgs) => {
  const shop = requestedShop(request);
  return redirect(shop ? `/app?shop=${shop}` : "/auth/login");
};
