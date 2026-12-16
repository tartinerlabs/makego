import posthog from "posthog-js";

const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;

if (token) {
  posthog.init(token, {
    // Proxied through next.config.ts rewrites so ad blockers don't drop events.
    api_host: "/ingest",
    ui_host: "https://eu.posthog.com",
    defaults: "2026-05-30",
    capture_exceptions: true,
  });
} else if (process.env.NODE_ENV === "development") {
  console.warn(
    "NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN is not set, so PostHog is off.",
  );
}
