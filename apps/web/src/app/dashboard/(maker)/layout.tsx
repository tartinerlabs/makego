import { AppShell } from "@web/components/app-shell";
import { getOwnerNavCounts } from "@web/lib/data";
import { type ReactNode, Suspense } from "react";

export default function MakerLayout({ children }: { children: ReactNode }) {
  return (
    <AppShell
      side="owner"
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
