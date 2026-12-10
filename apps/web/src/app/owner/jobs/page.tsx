import type { Metadata } from "next";
import { Suspense } from "react";
import { JobGroups } from "./_components/job-groups";
import { JobGroupsSkeleton } from "./_components/job-groups-skeleton";

export const metadata: Metadata = { title: "My jobs" };

export default function MyJobsPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-[26px] leading-[1.15] font-semibold tracking-[-0.025em] md:text-[30px]">
          My jobs
        </h1>
        <p className="mt-1 text-sm text-muted md:mt-1.5 md:text-[15px]">
          Requests you've accepted, from printing to handover.
        </p>
      </div>
      <Suspense fallback={<JobGroupsSkeleton />}>
        <JobGroups />
      </Suspense>
    </div>
  );
}
