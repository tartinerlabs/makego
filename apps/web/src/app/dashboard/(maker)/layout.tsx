import { AppShell } from "@web/components/app-shell";
import { getCurrentUser, getOwnerNavCounts } from "@web/lib/data";
import { Suspense } from "react";

export default function MakerLayout({ children }: LayoutProps<"/dashboard">) {
  return (
    <AppShell
      side="owner"
      user={getCurrentUser()}
      chips={{
        "/dashboard/requests": (
          <Suspense fallback={null}>
            <NavCount which="requests" />
          </Suspense>
        ),
        "/dashboard/jobs": (
          <Suspense fallback={null}>
            <NavCount which="activeJobs" />
          </Suspense>
        ),
      }}
    >
      {children}
    </AppShell>
  );
}

/** Open requests, or jobs accepted/printing/ready. Nothing when zero. */
async function NavCount({ which }: { which: "requests" | "activeJobs" }) {
  const count = (await getOwnerNavCounts())[which];
  return count > 0 ? count : null;
}
