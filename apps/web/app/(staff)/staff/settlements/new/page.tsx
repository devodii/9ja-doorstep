import type { Metadata } from "next";

import { redirect } from "next/navigation";

import { SettlementDraft } from "@/components/settlement-draft";

export const metadata: Metadata = { title: "Settle" };

export default async function Page({ searchParams }: { searchParams: Promise<{ merchant?: string }> }) {
  const { merchant } = await searchParams;
  if (!merchant) redirect("/staff/settlements");

  return <SettlementDraft merchantId={merchant} />;
}
