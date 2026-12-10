import type { VercelConfig } from "@vercel/config/v1";

export const config: VercelConfig = {
  regions: ["sin1"],
  // Migrate only after a successful build, so a failed build never leaves the
  // schema ahead of the code. Replaces the auto-detected `turbo run build`.
  buildCommand: "pnpm build && pnpm db:migrate",
};
