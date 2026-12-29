import { Chip, type Tone } from "@9ja-doorstep/shared-ui";
import {
  CheckCircleIcon,
  ClockIcon,
  type Icon,
  MopedIcon,
  PhoneSlashIcon,
  ProhibitIcon,
  SealCheckIcon,
} from "@phosphor-icons/react";

import { type OrderStatus, STATUS_LABEL, reasonLabel } from "@/lib/status";

export const STATUS_LOOK: Record<OrderStatus, { tone: Tone; icon: Icon }> = {
  pending: { tone: "warning", icon: ClockIcon },
  booked: { tone: "info", icon: SealCheckIcon },
  in_transit: { tone: "violet", icon: MopedIcon },
  delivered: { tone: "success", icon: CheckCircleIcon },
  failed: { tone: "danger", icon: PhoneSlashIcon },
  cancelled: { tone: "neutral", icon: ProhibitIcon },
};

export function StatusChip({ status, reason }: { status: OrderStatus; reason?: string | null }) {
  return (
    <div className="space-y-1">
      <Chip {...STATUS_LOOK[status]}>{STATUS_LABEL[status]}</Chip>
      {reason && <p className="text-xs text-muted-foreground">{reasonLabel(reason)}</p>}
    </div>
  );
}
