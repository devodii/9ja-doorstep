import type { PgColumn, PgTable } from "drizzle-orm/pg-core";

export type Tables<S> = { [K in keyof S as S[K] extends PgTable ? K : never]: S[K] & PgTable };
export type Column<T> = T extends PgTable ? keyof T["$inferSelect"] & string : never;
export type IdTable = PgTable & { id: PgColumn };

export type Operation = "select" | "insert" | "update" | "delete";
export type Grant<T, P> = {
  select?: true;
  insert?: true;
  delete?: true;
  update?: true | Column<T>[];
  own?: (principal: P) => Partial<Record<Column<T>, string | null>>;
};
export type Policy<S, P> = { [K in keyof Tables<S>]?: Grant<Tables<S>[K], P> };

export type Lookup<T extends PgTable> = {
  [K in keyof T["$inferSelect"]]?: T["$inferSelect"][K] | NonNullable<T["$inferSelect"][K]>[] | null;
};
