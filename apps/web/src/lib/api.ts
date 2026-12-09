import { withRelatedProject } from "@vercel/related-projects";

/**
 * Base URL of the Hono API, for server-side calls only.
 *
 * On Vercel previews and production, @vercel/related-projects resolves the
 * matching makego-api deployment. Everywhere else it falls back to API_URL,
 * which the dev script sets from `portless get api.makego`.
 */
export const apiHost = withRelatedProject({
  projectName: "makego-api",
  defaultHost: process.env.API_URL as string,
});
