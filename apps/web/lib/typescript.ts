import type { PgColumn, PgTable } from "drizzle-orm/pg-core";

export type IdTable = PgTable & { id: PgColumn };

export type Lookup<T extends PgTable> = {
  [K in keyof T["$inferSelect"]]?: T["$inferSelect"][K] | NonNullable<T["$inferSelect"][K]>[] | null;
};
