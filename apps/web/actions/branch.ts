"use server";

import { asc } from "drizzle-orm";

import { postRow, putRow, retrieveRows } from "@/actions/table";
import { branches, reasons, zones } from "@/db/schema";
import { branchSchema, reasonSchema, zoneSchema } from "@/lib/schemas";

export const retrieveBranches = retrieveRows(branches, asc(branches.name));
export const putBranch = putRow(branches, branchSchema.partial());

export const retrieveZones = retrieveRows(zones, asc(zones.name));
export const postZone = postRow(zones, zoneSchema);
export const putZone = putRow(zones, zoneSchema.partial());

export const retrieveReasons = retrieveRows(reasons, asc(reasons.code));
export const postReason = postRow(reasons, reasonSchema, ["admin", "staff"]);
