export type ApiRoute = {
  method: "GET" | "POST" | "PATCH";
  path: string;
  summary: string;
  adminOnly?: boolean;
  public?: boolean;
  body?: string;
  query?: string;
};

export const API_ROUTES = {
  createOrder: { method: "POST", path: "/orders", summary: "Create an order", body: "Order" },
  listOrders: { method: "GET", path: "/orders", summary: "List orders", query: "OrderFilters" },
  getOrder: { method: "GET", path: "/orders/{ref}", summary: "Get an order" },
  updateOrder: { method: "PATCH", path: "/orders/{ref}", summary: "Edit an order", body: "OrderPatch" },
  setStatus: { method: "POST", path: "/orders/{ref}/status", summary: "Change the status", body: "StatusChange" },
  assignRider: {
    method: "POST",
    path: "/orders/{ref}/assign",
    summary: "Assign or unassign a rider",
    body: "Assignment",
    adminOnly: true,
  },
  listOrderEvents: { method: "GET", path: "/orders/{ref}/events", summary: "List the events of an order" },
  addComment: { method: "POST", path: "/orders/{ref}/comments", summary: "Comment on an order", body: "Comment" },
  listEvents: { method: "GET", path: "/events", summary: "List events after a cursor", query: "EventCursor" },
  listRiders: { method: "GET", path: "/riders", summary: "List riders", adminOnly: true },
  listZones: { method: "GET", path: "/zones", summary: "List zones" },
  listMerchants: { method: "GET", path: "/merchants", summary: "List merchants", adminOnly: true },
  trackOrder: { method: "GET", path: "/track/{token}", summary: "Public tracking", public: true },
} satisfies Record<string, ApiRoute>;

export type Operation = keyof typeof API_ROUTES;
