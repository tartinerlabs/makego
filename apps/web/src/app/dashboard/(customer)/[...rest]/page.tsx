import { notFound } from "next/navigation";

/**
 * Catches any /dashboard URL no other route matches, so it shows this group's
 * not-found page inside the dashboard layout (sidebar kept) rather than the
 * plain root 404.
 */
export default function UnknownDashboardPage() {
  notFound();
}
