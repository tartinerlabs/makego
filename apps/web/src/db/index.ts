import { attachDatabasePool } from "@vercel/functions";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { authRelations } from "./schema/auth";
import { customerRelations } from "./schema/customers";
import { makerRelations } from "./schema/makers";
import { orderRelations } from "./schema/orders";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

attachDatabasePool(pool);

export const db = drizzle({
  client: pool,
  relations: {
    ...authRelations,
    ...makerRelations,
    ...customerRelations,
    ...orderRelations,
  },
});
