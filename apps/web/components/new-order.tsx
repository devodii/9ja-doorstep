"use client";

import { useRouter } from "next/navigation";

import { PageHeader } from "@9ja-doorstep/shared-ui";

import { OrderForm } from "./order-form";

export function NewOrder() {
  const router = useRouter();

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6">
      <PageHeader title="New order" description="Book a delivery for a merchant." />
      <OrderForm onSaved={(ref) => router.push(`/staff/orders/${ref}`)} />
    </div>
  );
}
