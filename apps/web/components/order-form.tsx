"use client";

import * as React from "react";

import Link from "next/link";

import {
  AmountField,
  Button,
  ComboboxField,
  DateTimeField,
  Form,
  ImageField,
  PhoneField,
  SectionCard,
  SelectField,
  SwitchField,
  TextField,
  TextareaField,
  useZodForm,
} from "@9ja-doorstep/shared-ui";
import {
  MoneyWavyIcon,
  NotePencilIcon,
  PackageIcon,
  PlusIcon,
  TrashIcon,
  UserCircleIcon,
  WarningIcon,
} from "@phosphor-icons/react";
import { format, subDays } from "date-fns";
import type { z } from "zod";
import { type Control, useFieldArray, useWatch } from "react-hook-form";

import { postOrder, putOrder, retrieveOrders } from "@/actions/order";
import { retrieveProducts } from "@/actions/product";
import { upload } from "@/hooks/upload";
import { useAction } from "@/hooks/use-action";
import { useActionQuery } from "@/hooks/use-action-query";
import { useMerchants, useZones } from "@/hooks/use-lookups";
import { zOrder } from "@/lib/api/zod.gen";
import { formatMoment, lagos } from "@/lib/time";

type Order = Awaited<ReturnType<typeof retrieveOrders>>["data"][number];
type Values = Parameters<typeof postOrder>[0];

const toInput = (at?: Date | null) => (at ? format(at, "yyyy-MM-dd'T'HH:mm") : null);

function Duplicates({ merchantId, phone }: { merchantId?: string; phone?: string | null }) {
  const enabled = !!merchantId && (phone?.length ?? 0) >= 14;
  const { data } = useActionQuery(
    ["orders", "duplicates", merchantId, phone],
    () => retrieveOrders({ merchantId, phone: phone!, createdFrom: format(subDays(lagos(), 7), "yyyy-MM-dd") }),
    { enabled }
  );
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

function MerchantPicker({ control }: { control: Control<z.input<typeof zOrder>, unknown, z.output<typeof zOrder>> }) {
  const merchants = useMerchants();

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <SelectField
        control={control}
        name="merchantId"
        label="Merchant"
        options={(merchants.data ?? []).map((m) => ({ value: m.id, label: m.name }))}
      />
      <TextField control={control} name="externalRef" label="Merchant reference" placeholder="Optional" />
    </div>
  );
}

type OrderFormProps = { order?: Order; asMerchant?: boolean; onSaved: (ref: string) => void };

export function OrderForm({ order, asMerchant, onSaved }: OrderFormProps) {
  const form = useZodForm(zOrder, {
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
      scheduledAt: toInput(order?.scheduledAt),
      deadlineAt: toInput(order?.deadlineAt),
      isUrgent: order?.isUrgent ?? false,
    },
  });
  const items = useFieldArray({ control: form.control, name: "items" });
  const [merchantId, phone, zoneId] = useWatch({
    control: form.control,
    name: ["merchantId", "recipientPhone", "zoneId"],
  });
  const zones = useZones();
  const products = useActionQuery(["products", merchantId], () => retrieveProducts({ merchantId }), {
    enabled: asMerchant || !!merchantId,
  });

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
      <SectionCard icon={UserCircleIcon} tone="info" title="Who it's for">
        {!order && !asMerchant && <MerchantPicker control={form.control} />}
        {!order && asMerchant && (
          <TextField control={form.control} name="externalRef" label="Your reference" placeholder="Optional" />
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
      </SectionCard>

      <SectionCard icon={PackageIcon} tone="violet" title="What's inside">
        {items.fields.map((item, index) => (
          <div key={item.id} className="flex items-start gap-2">
            <TextField
              control={form.control}
              name={`items.${index}.name`}
              list="products"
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
        <datalist id="products">
          {products.data?.map((product) => (
            <option key={product.id} value={product.name} />
          ))}
        </datalist>
        <Button type="button" variant="outline" size="sm" onClick={() => items.append({ name: "", qty: 1 })}>
          <PlusIcon />
          Add item
        </Button>
        <ImageField control={form.control} name="image" label="Package photo" upload={upload} />
      </SectionCard>

      <SectionCard icon={MoneyWavyIcon} tone="success" title="Money and timing">
        <div className="grid gap-4 sm:grid-cols-2">
          <AmountField control={form.control} name="codAmount" label="Amount to collect" prefix="₦" />
          {!asMerchant && <AmountField control={form.control} name="deliveryFee" label="Delivery fee" prefix="₦" />}
          <DateTimeField control={form.control} name="scheduledAt" label="Scheduled for" />
          <DateTimeField control={form.control} name="deadlineAt" label="Deliver before" />
        </div>
        <SwitchField control={form.control} name="isUrgent" label="Urgent" />
      </SectionCard>

      {!order && !asMerchant && (
        <SectionCard icon={NotePencilIcon} tone="warning" title="Note for the team">
          <TextareaField control={form.control} name="internalNote" aria-label="Internal note" />
        </SectionCard>
      )}

      <Button type="submit" size="lg" className="w-full" loading={save.isPending}>
        {order ? "Save changes" : "Create order"}
      </Button>
    </Form>
  );
}
