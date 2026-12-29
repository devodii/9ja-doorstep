"use server";

import { asc } from "drizzle-orm";

import { postRow, putRow, retrieveRows } from "@/actions/table";
import { branches, reasons, zones } from "@/db/schema";
import { zBranch, zReason, zZone, zBranchLookup, zReasonLookup, zZoneLookup } from "@/lib/api/zod.gen";

export const retrieveBranches = retrieveRows(branches, zBranchLookup, asc(branches.name));
export const putBranch = putRow(branches, zBranch.partial());

export const retrieveZones = retrieveRows(zones, zZoneLookup, asc(zones.name), {
  api: { method: "GET", path: "/zones", summary: "List zones" },
});
export const postZone = postRow(zones, zZone);
export const putZone = putRow(zones, zZone.partial());

export const retrieveReasons = retrieveRows(reasons, zReasonLookup, asc(reasons.code));
export const postReason = postRow(reasons, zReason, ["admin", "staff"]);
