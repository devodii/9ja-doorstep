import type { Metadata } from "next";

import { FindOrder } from "@/components/find-order";
import { PublicFrame } from "@/components/public-frame";

export const metadata: Metadata = { title: "Find my order", robots: { index: false, follow: false } };

export default function Page() {
  return (
    <PublicFrame>
      <FindOrder />
    </PublicFrame>
  );
}
