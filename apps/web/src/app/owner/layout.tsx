import { Suspense } from "react";
import { AppShell } from "@/components/app-shell";
import { getOwnerNavCounts } from "@/lib/data";

export default function OwnerLayout({ children }: LayoutProps<"/owner">) {
  return (
    <AppShell
      side="owner"
      chips={{
        "/owner": (
          <Suspense fallback={null}>
            <NavCount which="requests" />
          </Suspense>
        ),
        "/owner/jobs": (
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
