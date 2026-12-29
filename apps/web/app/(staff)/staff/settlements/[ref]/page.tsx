import type { Metadata } from "next";

import { SettlementDetail } from "@/components/settlement-detail";

export const metadata: Metadata = { title: "Settlement" };

export default async function Page({ params }: { params: Promise<{ ref: string }> }) {
  return <SettlementDetail settlementRef={(await params).ref} canPay />;
}
