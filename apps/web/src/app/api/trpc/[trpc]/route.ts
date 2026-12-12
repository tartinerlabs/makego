import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { createContext } from "@web/trpc/init";
import { appRouter } from "@web/trpc/router";

const handler = (req: Request) =>
  fetchRequestHandler({
    endpoint: "/api/trpc",
    req,
    router: appRouter,
    createContext,
  });

export { handler as GET, handler as POST };
