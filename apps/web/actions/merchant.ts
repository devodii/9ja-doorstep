"use server";

import { asc } from "drizzle-orm";

import { postRow, putRow, retrieveRows } from "@/actions/table";
import { merchants } from "@/db/schema";
import { merchantSchema } from "@/lib/schemas";

export const retrieveMerchants = retrieveRows(merchants, asc(merchants.name), ["admin", "staff"]);
export const postMerchant = postRow(merchants, merchantSchema);
export const putMerchant = putRow(merchants, merchantSchema.partial());
