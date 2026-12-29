import type { Metadata } from "next";

import { CashSheet } from "@/components/cash-sheet";
import { lagos } from "@/lib/time";

export const metadata: Metadata = { title: "Cash sheet" };

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ date?: string }>;
}) {
  const today = lagos(new Date()).toLocaleDateString("en-CA");

  return <CashSheet riderId={(await params).id} date={(await searchParams).date ?? today} />;
}
