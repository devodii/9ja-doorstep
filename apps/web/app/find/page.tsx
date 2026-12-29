import type { Metadata } from "next";

import { FindOrder } from "@/components/find-order";

export const metadata: Metadata = { title: "Find my order", robots: { index: false, follow: false } };

export default function Page() {
  return <FindOrder />;
}
