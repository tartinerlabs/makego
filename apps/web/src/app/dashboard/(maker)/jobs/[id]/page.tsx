import type { Metadata } from "next";
import { Suspense } from "react";
import { JobDetail } from "./components/job-detail";
import { JobDetailSkeleton } from "./components/job-detail-skeleton";

export const metadata: Metadata = { title: "Job" };

export default function JobPage({ params }: PageProps<"/dashboard/jobs/[id]">) {
  return (
    <Suspense fallback={<JobDetailSkeleton />}>
      <JobDetail params={params} />
    </Suspense>
  );
}
