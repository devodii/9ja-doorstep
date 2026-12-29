import { type SQL, eq, getTableColumns, inArray, isNull } from "drizzle-orm";
import type { PgTable } from "drizzle-orm/pg-core";
import type { ZodObject } from "zod";

import type { Lookup } from "./typescript";

export type PageParams = { limit?: number; cursor?: string | null };
export type Page<T> = { data: T[]; nextCursor: string | null };

export function match<T extends PgTable>(table: T, fields: Lookup<T>) {
  const columns = getTableColumns(table);

  return Object.entries<unknown>(fields).flatMap(([key, value]): SQL[] => {
    if (value === undefined) return [];
    if (value === null) return [isNull(columns[key])];
    if (Array.isArray(value)) return value.length ? [inArray(columns[key], value)] : [];
    return [eq(columns[key], value)];
  });
}

function json(value: string) {
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

export function readQuery(schema: ZodObject, search: URLSearchParams) {
  return Object.fromEntries(
    [...search].map(([key, value]) => {
      const readings = [value, json(value), value.split(",")];
      const field = schema.shape[key];

      return [key, readings.find((reading) => field?.safeParse(reading).success) ?? value];
    })
  );
}

export function pageWindow({ limit = 25, cursor }: PageParams = {}) {
  const size = Math.min(Math.max(limit, 1), 100);
  const offset = Math.max(Number.parseInt(cursor ?? "", 10) || 0, 0);

  return {
    limit: size + 1,
    offset,
    toPage: <T>(rows: T[]): Page<T> => ({
      data: rows.slice(0, size),
      nextCursor: rows.length > size ? String(offset + size) : null,
    }),
  };
}
