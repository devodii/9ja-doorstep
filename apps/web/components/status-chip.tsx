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
