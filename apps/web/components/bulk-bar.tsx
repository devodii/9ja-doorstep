"use client";

import * as React from "react";

import { Button, OptionSelect, toast } from "@9ja-doorstep/shared-ui";

import { assignRider, setStatus } from "@/actions/order";
import { useAction } from "@/hooks/use-action";
import { useReasons, useRiders } from "@/hooks/use-lookups";
import { execute } from "@/lib/action-handler";
import { type OrderStatus, REASONS, STATUS_LABEL, reasonLabel } from "@/lib/status";

const TARGETS: OrderStatus[] = ["booked", "pending", "failed", "cancelled"];

export function BulkBar({ refs, onDone }: { refs: string[]; onDone: () => void }) {
  const [status, setNext] = React.useState<OrderStatus | "">("");
  const [reason, setReason] = React.useState("");
  const riders = useRiders();
  const needsReason = !!status && REASONS[status].required;
  const custom = (useReasons().data ?? []).filter((r) => r.status === status).map((r) => r.code);
  const codes = status ? [...new Set([...REASONS[status].codes, ...custom])] : [];

  const apply = useAction(
    async (change: (ref: string) => Promise<unknown>) => {
      const results = await Promise.allSettled(refs.map((ref) => execute(change(ref))));
      const failed = results.filter((result) => result.status === "rejected");
      if (failed.length) toast.error(`${failed.length} of ${refs.length} not changed. ${failed[0].reason.message}`);
      else toast.success(`${refs.length} updated`);
    },
    { invalidate: [["orders"], ["riders"]], onSuccess: onDone }
  );

  return (
    <div className="sticky top-16 z-10 flex flex-wrap items-center gap-2 rounded-xl border bg-card p-2 shadow-md">
      <p className="px-2 text-sm font-medium">{refs.length} selected</p>
      <OptionSelect
        value=""
        placeholder="Assign rider"
        onValueChange={(riderId) => apply.mutate((ref) => assignRider(ref, { riderId }))}
        options={(riders.data ?? []).map((rider) => ({ value: rider.id, label: rider.name }))}
        disabled={apply.isPending}
        triggerAria-label="Assign rider"
      />
      <OptionSelect
        value={status}
        placeholder="Change status"
        onValueChange={(next) => {
          setNext(next as OrderStatus);
          setReason("");
        }}
        options={TARGETS.map((value) => ({ value, label: STATUS_LABEL[value] }))}
        triggerAria-label="Change status"
      />
      {needsReason && (
        <OptionSelect
          value={reason}
          placeholder="Reason"
          onValueChange={setReason}
          options={codes.map((value) => ({ value, label: reasonLabel(value) }))}
          triggerAria-label="Reason"
        />
      )}
      {status && (
        <Button
          disabled={apply.isPending || (needsReason && !reason)}
          onClick={() => apply.mutate((ref) => setStatus(ref, { status, statusReason: reason || null }))}
        >
          Apply
        </Button>
      )}
      <Button variant="ghost" size="sm" className="ml-auto" onClick={onDone}>
        Clear
      </Button>
    </div>
  );
}
