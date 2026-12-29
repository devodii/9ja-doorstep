import { Chip, type Tone } from "@9ja-doorstep/shared-ui";
import {
  CheckCircleIcon,
  ClockIcon,
  type Icon,
  MopedIcon,
  PhoneSlashIcon,
  ProhibitIcon,
  SealCheckIcon,
  WarningIcon,
} from "@phosphor-icons/react";

import { ALERTS, type Alert, type OrderStatus, STATUS_LABEL, reasonLabel } from "@/lib/status";

export const STATUS_LOOK: Record<OrderStatus, { tone: Tone; icon: Icon; action: string }> = {
  pending: { tone: "warning", icon: ClockIcon, action: "Move back to pending" },
  booked: { tone: "info", icon: SealCheckIcon, action: "Mark booked" },
  in_transit: { tone: "violet", icon: MopedIcon, action: "Start delivery" },
  delivered: { tone: "success", icon: CheckCircleIcon, action: "Mark delivered" },
  failed: { tone: "danger", icon: PhoneSlashIcon, action: "Mark failed" },
  cancelled: { tone: "neutral", icon: ProhibitIcon, action: "Cancel order" },
};

export function StatusChip({ status, reason }: { status: OrderStatus; reason?: string | null }) {
  return (
    <div className="space-y-1">
      <Chip tone={STATUS_LOOK[status].tone} icon={STATUS_LOOK[status].icon}>
        {STATUS_LABEL[status]}
      </Chip>
      {reason && <p className="text-xs text-muted-foreground">{reasonLabel(reason)}</p>}
    </div>
  );
}

export function AlertChips({ status, meta }: { status: OrderStatus; meta: Record<string, unknown> }) {
  return Object.keys((meta.alerts ?? {}) as object).map((key) => {
    const { label, statuses } = ALERTS[key as Alert];

    return (
      (statuses as OrderStatus[]).includes(status) && (
        <Chip key={key} tone="warning" icon={WarningIcon}>
          {label}
        </Chip>
      )
    );
  });
}

export function StatusNote({
  status,
  reason,
  note,
}: {
  status: OrderStatus;
  reason: string | null;
  note?: string | null;
}) {
  const { tone, icon: StatusIcon } = STATUS_LOOK[status];
  const text = [reason && reasonLabel(reason), note].filter(Boolean).join(" · ");

  return (
    text && (
      <p data-tone={tone} className="flex items-center gap-2 rounded-lg border tone-surface px-3 py-2 text-sm">
        <StatusIcon weight="duotone" className="size-4 shrink-0" />
        {text}
      </p>
    )
  );
}
