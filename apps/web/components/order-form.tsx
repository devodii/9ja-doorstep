"use client";

import * as React from "react";

import Link from "next/link";

import {
  AmountField,
  Button,
  ComboboxField,
  Form,
  ImageField,
  PhoneField,
  SelectField,
  SwitchField,
  TextField,
  TextareaField,
  useZodForm,
} from "@9ja-doorstep/shared-ui";
import { PlusIcon, TrashIcon, WarningIcon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { useFieldArray, useWatch } from "react-hook-form";

import { retrieveZones } from "@/actions/branch";
import { retrieveMerchants } from "@/actions/merchant";
import { postOrder, putOrder, retrieveOrders } from "@/actions/order";
import { upload } from "@/hooks/upload";
import { useAction } from "@/hooks/use-action";
import { execute } from "@/lib/action-handler";
import { orderSchema } from "@/lib/schemas";
import { formatMoment, lagosDay, toInputValue } from "@/lib/time";

type Order = Awaited<ReturnType<typeof retrieveOrders>>["data"][number];
type Values = Parameters<typeof postOrder>[0];

const WEEK = 7 * 24 * 60 * 60 * 1000;

function Duplicates({ merchantId, phone }: { merchantId?: string; phone?: string | null }) {
  const enabled = !!merchantId && (phone?.length ?? 0) >= 14;
  const { data } = useQuery({
    queryKey: ["orders", "duplicates", merchantId, phone],
    enabled,
    queryFn: () =>
      execute(retrieveOrders({ merchantId, phone: phone!, createdFrom: lagosDay(new Date(Date.now() - WEEK)) })),
  });
  const open = data?.data.filter((order) => order.status !== "cancelled") ?? [];
  if (!enabled || !open.length) return null;

  return (
    <div data-tone="warning" role="status" className="space-y-1 rounded-lg border tone-surface p-3 text-sm">
      <p className="flex items-center gap-2 font-medium">
        <WarningIcon weight="fill" />
        This number already has an order from the last 7 days
      </p>
      {open.map((order) => (
        <Link key={order.ref} href={`/staff/orders/${order.ref}`} target="_blank" className="block underline">
          {order.ref} · {formatMoment(order.createdAt)}
        </Link>
      ))}
    </div>
  );
}

export function OrderForm({ order, onSaved }: { order?: Order; onSaved: (ref: string) => void }) {
  const form = useZodForm(orderSchema, {
    defaultValues: {
      merchantId: order?.merchantId,
      externalRef: order?.externalRef ?? null,
      recipientName: order?.recipientName ?? null,
      recipientPhone: order?.recipientPhone ?? "",
      recipientPhone2: order?.recipientPhone2 ?? null,
      address: order?.address ?? "",
      zoneId: order?.zoneId ?? null,
      items: order?.items ?? [{ name: "", qty: 1 }],
      image: order?.image ?? null,
      codAmount: order?.codAmount,
      deliveryFee: order?.deliveryFee ?? null,
      scheduledAt: toInputValue(order?.scheduledAt ?? null),
      deadlineAt: toInputValue(order?.deadlineAt ?? null),
      isUrgent: order?.isUrgent ?? false,
    },
  });
  const items = useFieldArray({ control: form.control, name: "items" });
  const [merchantId, phone, zoneId] = useWatch({
    control: form.control,
    name: ["merchantId", "recipientPhone", "zoneId"],
  });
  const merchants = useQuery({ queryKey: ["merchants"], queryFn: () => execute(retrieveMerchants()) });
  const zones = useQuery({ queryKey: ["zones"], queryFn: () => execute(retrieveZones()) });

  React.useEffect(() => {
    const fee = zones.data?.find((zone) => zone.id === zoneId)?.deliveryFee;
    if (fee != null && form.getFieldState("zoneId").isDirty) form.setValue("deliveryFee", fee);
  }, [zoneId, zones.data, form]);

  const save = useAction(
    async (values: Values) => {
      if (!order) return postOrder(values, crypto.randomUUID());
      const { merchantId: _, ...changes } = values;

      return putOrder(order.ref, changes);
    },
    {
      invalidate: [["orders"], ["events"]],
      successMsg: order ? "Order updated" : "Order created",
      onSuccess: (saved) => onSaved((saved as { ref: string }).ref),
    }
  );

  return (
    <Form form={form} onSubmit={(values) => save.mutate(values as Values)} className="space-y-6">
      {!order && (
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            control={form.control}
            name="merchantId"
            label="Merchant"
            options={(merchants.data ?? []).map((m) => ({ value: m.id, label: m.name }))}
          />
          <TextField control={form.control} name="externalRef" label="Merchant reference" placeholder="Optional" />
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField control={form.control} name="recipientName" label="Recipient" />
        <PhoneField control={form.control} name="recipientPhone" label="Phone" />
        <PhoneField control={form.control} name="recipientPhone2" label="Second phone" />
        <ComboboxField
          control={form.control}
          name="zoneId"
          label="Zone"
          placeholder="Search area"
          options={(zones.data ?? []).map((zone) => ({
            value: zone.id,
            label: zone.name,
            hint: zone.isServiceable ? undefined : "Not served",
            keywords: zone.aliases,
          }))}
        />
      </div>
      <Duplicates merchantId={merchantId} phone={phone} />
      <TextareaField control={form.control} name="address" label="Address" />

      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm font-medium">Items</legend>
        {items.fields.map((item, index) => (
          <div key={item.id} className="flex items-start gap-2">
            <TextField
              control={form.control}
              name={`items.${index}.name`}
              aria-label="Item"
              placeholder="Item"
              wrapperClassName="flex-1"
            />
            <TextField
              control={form.control}
              name={`items.${index}.qty`}
              aria-label="Quantity"
              type="number"
              min={1}
              wrapperClassName="w-20"
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Remove item"
              disabled={items.fields.length === 1}
              onClick={() => items.remove(index)}
            >
              <TrashIcon />
            </Button>
          </div>
        ))}
        <Button type="button" variant="outline" size="sm" onClick={() => items.append({ name: "", qty: 1 })}>
          <PlusIcon />
          Add item
        </Button>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <AmountField control={form.control} name="codAmount" label="Amount to collect" prefix="₦" />
        <AmountField control={form.control} name="deliveryFee" label="Delivery fee" prefix="₦" />
        <TextField control={form.control} name="scheduledAt" label="Scheduled for" type="datetime-local" />
        <TextField control={form.control} name="deadlineAt" label="Deliver before" type="datetime-local" />
      </div>
      <SwitchField control={form.control} name="isUrgent" label="Urgent" />
      <ImageField control={form.control} name="image" label="Package photo" upload={upload} />
      {!order && <TextareaField control={form.control} name="internalNote" label="Internal note" />}

      <Button type="submit" size="lg" className="w-full" disabled={save.isPending}>
        {order ? "Save changes" : "Create order"}
      </Button>
    </Form>
  );
}
