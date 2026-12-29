import "server-only";

import { type SQL, and, eq } from "drizzle-orm";
import type { PgTable } from "drizzle-orm/pg-core";
import { z } from "zod";

import { can } from "@/actions/auth";
import { actionHandler } from "@/actions/handler";
import { db } from "@/db";
import { AppError } from "@/lib/action-handler";
import { match } from "@/lib/query";
import type { IdTable, Lookup } from "@/lib/typescript";

export const retrieveRows = <T extends PgTable>(table: T, ...orderBy: SQL[]) =>
  actionHandler({
    auth: ["select", table as PgTable],
    handler: async ({ where }, lookup: Lookup<T> = {}) => {
      const rows = await db
        .select()
        .from(table as PgTable)
        .where(and(where, ...match(table, lookup)))
        .orderBy(...orderBy);

      return rows as T["$inferSelect"][];
    },
  });

export const postRow = <T extends PgTable, S extends z.ZodType>(table: T, schema: S) =>
  actionHandler({
    auth: ["insert", table as PgTable],
    schema: z.tuple([schema]) as unknown as z.ZodType<[z.output<S>], [z.input<S>]>,
    handler: async (_, values) => {
      const [row] = (await db
        .insert(table)
        .values(values as T["$inferInsert"])
        .returning()) as T["$inferSelect"][];

      return row;
    },
  });

export const putRow = <T extends IdTable, S extends z.ZodType>(table: T, schema: S) =>
  actionHandler({
    auth: ["update", table as PgTable],
    schema: z.tuple([z.uuid(), schema]) as unknown as z.ZodType<[string, z.output<S>], [string, z.input<S>]>,
    handler: async ({ auth, where }, id, patch) => {
      const columns = Object.keys(patch as object);
      if (!can(auth, "update", table, { columns })) throw new AppError("forbidden", "You can't change that");

      const [row] = (await db
        .update(table as PgTable)
        .set(patch as object)
        .where(and(where, eq(table.id, id)))
        .returning()) as T["$inferSelect"][];
      if (!row) throw new AppError("not_found", "Not found");

      return row;
    },
  });
