import type { Metadata } from "next";

import { PublicFrame } from "@/components/public-frame";
import { Tracking } from "@/components/tracking";

export const metadata: Metadata = { title: "Track your order", robots: { index: false, follow: false } };

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  return (
    <PublicFrame>
      <Tracking token={(await params).token} />
    </PublicFrame>
  );
}
