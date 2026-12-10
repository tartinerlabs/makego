import { attachDatabasePool } from "@vercel/functions";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { authRelations } from "./schema/auth";
import { customerRelations } from "./schema/customers";
import { ownerRelations } from "./schema/owners";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

attachDatabasePool(pool);

export const db = drizzle({
  client: pool,
  relations: { ...authRelations, ...ownerRelations, ...customerRelations },
});
