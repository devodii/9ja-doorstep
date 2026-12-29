import type { Metadata } from "next";

import { MerchantOrders } from "@/components/merchant-orders";

export const metadata: Metadata = { title: "Your orders" };

export default function Page() {
  return <MerchantOrders />;
}
