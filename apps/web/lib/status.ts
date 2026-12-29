export const ROLES = ["admin", "staff", "rider", "merchant"] as const;
export const ORDER_STATUS = ["pending", "booked", "in_transit", "delivered", "failed", "cancelled"] as const;
export const ORDER_SOURCE = ["web", "api"] as const;
export const EVENT_KIND = ["created", "status", "assigned", "edited", "comment", "call", "attachment"] as const;
export const VISIBILITY = ["internal", "merchant", "public"] as const;
export const WEBHOOK_EVENTS = [
  "order.created",
  "order.booked",
  "order.assigned",
  "order.in_transit",
  "order.delivered",
  "order.failed",
  "order.cancelled",
  "order.updated",
  "order.comment",
  "settlement.paid",
] as const;
export const OUTBOX_STATUS = ["queued", "sent", "failed", "dead"] as const;
export const PAYMENT_METHOD = ["cash", "transfer", "pos"] as const;

export type Role = (typeof ROLES)[number];

export const ROLE_HOME: Record<Role, string> = {
  admin: "/staff",
  staff: "/staff",
  rider: "/rider",
  merchant: "/merchant/orders",
};
export type OrderStatus = (typeof ORDER_STATUS)[number];
export type EventKind = (typeof EVENT_KIND)[number];
export type Visibility = (typeof VISIBILITY)[number];
export type PaymentMethod = (typeof PAYMENT_METHOD)[number];

export const TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ["booked", "failed", "cancelled"],
  booked: ["in_transit", "pending", "failed", "cancelled"],
  in_transit: ["delivered", "failed", "booked"],
  delivered: [],
  failed: ["booked", "cancelled"],
  cancelled: [],
};

export const REASONS: Record<OrderStatus, { codes: string[]; required: boolean }> = {
  pending: {
    required: false,
    codes: [
      "not_picking_calls",
      "number_unreachable",
      "customer_will_call_back",
      "customer_rescheduled",
      "awaiting_merchant",
      "address_unclear",
      "out_of_stock",
      "returned_to_office",
    ],
  },
  booked: { required: false, codes: ["scheduled", "awaiting_rider", "waybill"] },
  in_transit: { required: false, codes: [] },
  delivered: { required: false, codes: [] },
  failed: {
    required: true,
    codes: [
      "not_picking_calls",
      "customer_not_at_location",
      "customer_unavailable",
      "customer_no_money",
      "customer_refused",
      "wrong_item",
      "rider_ran_out_of_time",
      "expired",
    ],
  },
  cancelled: {
    required: true,
    codes: ["customer_cancelled", "merchant_cancelled", "duplicate", "already_received", "outside_service_area"],
  },
};

export const STATUS_LABEL: Record<OrderStatus, string> = {
  pending: "Pending",
  booked: "Booked",
  in_transit: "On the way",
  delivered: "Delivered",
  failed: "Failed",
  cancelled: "Cancelled",
};

export const reasonLabel = (code: string) => code.charAt(0).toUpperCase() + code.slice(1).replaceAll("_", " ");

export const canTransition = (from: OrderStatus, to: OrderStatus) => TRANSITIONS[from].includes(to);

export const validateReason = (status: OrderStatus, reason?: string | null, custom: string[] = []) => {
  if (!reason) return REASONS[status].required ? ("reason_required" as const) : null;
  return [...REASONS[status].codes, ...custom].includes(reason) ? null : ("validation_failed" as const);
};

const OPEN: OrderStatus[] = ["pending", "booked", "in_transit", "failed"];

type ViewFilter = {
  status?: OrderStatus[];
  reason?: string[] | "any" | "none";
  riderId?: string | null;
  due?: "today" | "overdue";
  settled?: boolean;
};

export const VIEWS = {
  all: { label: "All", filter: {} },
  needs_calling: { label: "Needs calling", filter: { status: ["pending"], reason: "none" } },
  stuck: { label: "Stuck", filter: { status: ["pending"], reason: "any" } },
  unassigned: { label: "Unassigned", filter: { status: ["booked"], riderId: null } },
  due_today: { label: "Due today", filter: { status: OPEN, due: "today" } },
  late: { label: "Late", filter: { status: OPEN, due: "overdue" } },
  out_now: { label: "Out now", filter: { status: ["in_transit"] } },
  retry: { label: "Retry", filter: { status: ["failed"] } },
  unsettled: { label: "Unsettled", filter: { status: ["delivered"], settled: false } },
  action_needed: {
    label: "Action needed",
    filter: {
      status: ["pending"],
      reason: ["not_picking_calls", "number_unreachable", "address_unclear", "awaiting_merchant", "out_of_stock"],
    },
  },
} satisfies Record<string, { label: string; filter: ViewFilter }>;

export type View = keyof typeof VIEWS;

export const STATUS_TARGETS: Partial<Record<Role, OrderStatus[]>> = {
  rider: ["in_transit", "delivered", "failed"],
  merchant: ["cancelled"],
};

export const EDITABLE_WHILE: Partial<Record<Role, OrderStatus[]>> = { merchant: ["pending", "booked"] };

export const ALERTS = {
  no_rider: { label: "Due soon, no rider", statuses: ["pending", "booked"] },
  not_called: { label: "Not called yet", statuses: ["pending"] },
  long_trip: { label: "Out over 3 hours", statuses: ["in_transit"] },
} satisfies Record<string, { label: string; statuses: OrderStatus[] }>;

export type Alert = keyof typeof ALERTS;
export type WebhookEvent = (typeof WEBHOOK_EVENTS)[number];

export const POSITION_FRESH_MINUTES = 10;

export const STOCK_KIND = ["received", "returned", "removed", "delivered"] as const;
