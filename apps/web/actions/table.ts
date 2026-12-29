import "server-only";

import { type SQL, and, eq } from "drizzle-orm";
import type { PgTable } from "drizzle-orm/pg-core";
import { createSelectSchema } from "drizzle-zod";
import { z } from "zod";

import { actionHandler } from "@/actions/handler";
import { db } from "@/db";
import { AppError } from "@/lib/action-handler";
import { match } from "@/lib/query";
import type { Role } from "@/lib/status";
import type { IdTable, Lookup } from "@/lib/typescript";

export const retrieveRows = <T extends PgTable>(table: T, orderBy: SQL, roles?: Role[]) =>
  actionHandler({
    roles,
    schema: z.tuple([createSelectSchema(table).partial().strict().optional()]) as unknown as z.ZodType<
      [Lookup<T>?],
      [Lookup<T>?]
    >,
    handler: async (_, lookup = {}) => {
      const rows = await db
        .select()
        .from(table as PgTable)
        .where(and(...match(table, lookup)))
        .orderBy(orderBy);

      return rows as T["$inferSelect"][];
    },
  });

export const postRow = <T extends PgTable, S extends z.ZodType>(table: T, schema: S, roles: Role[] = ["admin"]) =>
  actionHandler({
    roles,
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
    roles: ["admin"],
    schema: z.tuple([z.uuid(), schema]) as unknown as z.ZodType<[string, z.output<S>], [string, z.input<S>]>,
    handler: async (_, id, patch) => {
      const [row] = (await db
        .update(table as PgTable)
        .set(patch as object)
        .where(eq(table.id, id))
        .returning()) as T["$inferSelect"][];
      if (!row) throw new AppError("not_found", "Not found");

      return row;
    },
  });
