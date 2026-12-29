"use client";

import { useRouter } from "next/navigation";

import { PageHeader } from "@9ja-doorstep/shared-ui";

import { OrderForm } from "./order-form";

export function NewOrder({ asMerchant }: { asMerchant?: boolean }) {
  const router = useRouter();

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6">
      <PageHeader title="New order" description={asMerchant ? "Book a delivery." : "Book a delivery for a merchant."} />
      <OrderForm
        asMerchant={asMerchant}
        onSaved={(ref) => router.push(`${asMerchant ? "/merchant" : "/staff"}/orders/${ref}`)}
      />
    </div>
  );
}
