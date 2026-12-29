import type { Metadata } from "next";

import { Stock } from "@/components/stock";

export const metadata: Metadata = { title: "Stock" };

export default function Page() {
  return <Stock canEdit />;
}
