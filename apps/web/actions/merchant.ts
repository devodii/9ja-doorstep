"use server";

import { asc } from "drizzle-orm";

import { postRow, putRow, retrieveRows } from "@/actions/table";
import { merchants } from "@/db/schema";
import { zMerchant, zMerchantLookup } from "@/lib/api/zod.gen";

export const retrieveMerchants = retrieveRows(merchants, zMerchantLookup, asc(merchants.name), {
  roles: ["admin", "staff"],
  api: { method: "GET", path: "/merchants", summary: "List merchants" },
});
export const postMerchant = postRow(merchants, zMerchant);
export const putMerchant = putRow(merchants, zMerchant.partial());
