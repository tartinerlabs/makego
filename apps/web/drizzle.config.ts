import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./src/db/schema",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL_UNPOOLED as string,
  },
  // drizzle-kit 1.0 RC otherwise tries to DROP the pg_stat_statements
  // extension's views and Neon-managed schemas (auth, pgrst)
  schemaFilter: ["public"],
  tablesFilter: ["*", "!pg_stat_statements", "!pg_stat_statements_info"],
});
