import { sql } from "drizzle-orm";

import { db } from ".";

await db.execute(sql`drop schema if exists public cascade`);
await db.execute(sql`drop schema if exists drizzle cascade`);
await db.execute(sql`create schema public`);
await db.$client.end();
