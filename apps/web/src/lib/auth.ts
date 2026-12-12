import { drizzleAdapter } from "@better-auth/drizzle-adapter/relations-v2";
import { db } from "@web/db";
import * as schema from "@web/db/schema/auth";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { oAuthProxy } from "better-auth/plugins";

export const auth = betterAuth({
  // One allowlist for every host the app runs on. BETTER_AUTH_URL holds the
  // production URL; oAuthProxy uses it so previews and local logins go
  // through production's Google callback.
  baseURL: {
    allowedHosts: [
      new URL(process.env.BETTER_AUTH_URL as string).host,
      "makego-web-*.vercel.app",
      "makego.localhost",
      // portless prefixes worktree servers with the branch name
      "*.makego.localhost",
    ],
    protocol: "https",
  },
  database: drizzleAdapter(db, {
    provider: "pg",
    schema,
    usePlural: true,
  }),
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID as string,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
    },
  },
  plugins: [
    oAuthProxy({
      productionURL: process.env.BETTER_AUTH_URL,
      secret: process.env.OAUTH_PROXY_SECRET,
    }),
    nextCookies(),
  ],
});
