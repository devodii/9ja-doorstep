import { z } from "zod";

import { postOrder, retrieveOrders } from "@/actions/order";
import { execute } from "@/lib/action-handler";
import { apiHandler } from "@/lib/api-handler";
import { orderSchema } from "@/lib/schemas";
import { ORDER_STATUS } from "@/lib/status";

export const GET = apiHandler({
  schema: {
    query: z.object({
      limit: z.coerce.number().int().optional(),
      cursor: z.string().optional(),
      status: z
        .enum(ORDER_STATUS)
        .transform((status) => [status])
        .optional(),
      externalRef: z.string().optional(),
      q: z.string().optional(),
    }),
  },
  handler: async ({ query }) => execute(retrieveOrders(query)),
});

export const POST = apiHandler({
  schema: { body: orderSchema },
  handler: async ({ body }) => execute(postOrder(body)),
});
