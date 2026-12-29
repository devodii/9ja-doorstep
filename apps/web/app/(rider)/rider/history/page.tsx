import type { Metadata } from "next";

import { RiderHistory } from "@/components/rider-orders";

export const metadata: Metadata = { title: "History" };

export default function Page() {
  return <RiderHistory />;
}
