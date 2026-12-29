import { z } from "zod";

import { putOrder, retrieveOrders } from "@/actions/order";
import { AppError, execute } from "@/lib/action-handler";
import { apiHandler } from "@/lib/api-handler";
import { orderSchema } from "@/lib/schemas";

const params = z.object({ ref: z.string() });

export const GET = apiHandler({
  schema: { params },
  handler: async ({ params: { ref } }) => {
    const { data } = await execute(retrieveOrders({ ref }));
    if (!data[0]) throw new AppError("not_found", "Order not found");

    return data[0];
  },
});

export const PATCH = apiHandler({
  schema: { params, body: orderSchema.omit({ merchantId: true, branchId: true, internalNote: true }).partial() },
  handler: async ({ params: { ref }, body }) => execute(putOrder(ref, body)),
});
