import type { Metadata } from "next";

import { IntroLayout } from "@9ja-doorstep/shared-ui";

import { Tracking } from "@/components/tracking";

export const metadata: Metadata = { title: "Track your order", robots: { index: false, follow: false } };

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  return (
    <IntroLayout name="9ja Doorstep">
      <Tracking token={(await params).token} />
    </IntroLayout>
  );
}
