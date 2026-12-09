import type { Metadata } from "next";
import { Suspense } from "react";
import { JobDetail } from "../jobs/[id]/_components/job-detail";
import { JobDetailSkeleton } from "../jobs/[id]/_components/job-detail-skeleton";

export const metadata: Metadata = { title: "Job" };

/** An open job, seen from the job board. */
export default function BoardJobPage({ params }: PageProps<"/owner/[id]">) {
  return (
    <Suspense fallback={<JobDetailSkeleton />}>
      <JobDetail params={params} onBoard />
    </Suspense>
  );
}
