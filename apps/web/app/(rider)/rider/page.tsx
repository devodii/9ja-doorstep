import type { Metadata } from "next";

import { RiderToday } from "@/components/rider-orders";

export const metadata: Metadata = { title: "Today" };

export default function Page() {
  return <RiderToday />;
}
