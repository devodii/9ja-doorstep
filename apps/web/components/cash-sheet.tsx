"use client";

import { useRouter } from "next/navigation";

import { EmptyState, PageHeader, formatMoney } from "@9ja-doorstep/shared-ui";
import { HandCoinsIcon } from "@phosphor-icons/react";

import { retrieveOrders } from "@/actions/order";
import { useActionQuery } from "@/hooks/use-action-query";

export function CashSheet({ riderId, date }: { riderId: string; date: string }) {
  const router = useRouter();
  const query = useActionQuery(["cash", riderId, date], () =>
    retrieveOrders({ riderId, status: ["delivered"], deliveredOn: date, limit: 100 })
  );
  const orders = query.data?.data ?? [];
  const cash = orders.filter((order) => order.paymentMethod === "cash");
  const total = cash.reduce((sum, order) => sum + (order.collectedAmount ?? 0), 0);

  return (
    <>
      <PageHeader title={orders[0]?.rider?.name ?? "Cash sheet"} description="Delivered orders and cash to hand over.">
        <input
          type="date"
          aria-label="Day"
          value={date}
          onChange={(e) => e.target.value && router.replace(`?date=${e.target.value}`)}
          className="h-9 rounded-lg border bg-background px-3 text-sm"
        />
      </PageHeader>
      <div className="rounded-xl border bg-card p-5">
        <p className="text-xs text-muted-foreground">Cash to hand over</p>
        <p className="font-display text-4xl tabular-nums">{formatMoney(total)}</p>
      </div>
      {!query.isLoading && !orders.length ? (
        <EmptyState icon={HandCoinsIcon} title="No deliveries that day" description="Pick another day." />
      ) : (
        <ul className="divide-y rounded-xl border bg-card">
          {orders.map((order) => (
            <li key={order.id} className="flex items-center justify-between gap-3 p-3">
              <div>
                <p className="text-sm font-medium">{order.ref}</p>
                <p className="text-xs text-muted-foreground">
                  {order.recipientName ?? order.recipientPhone} · {order.paymentMethod}
                </p>
              </div>
              <p className="font-semibold tabular-nums">{formatMoney(order.collectedAmount ?? 0)}</p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
