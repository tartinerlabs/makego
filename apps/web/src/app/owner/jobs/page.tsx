import { Card } from "@heroui/react";
import { listMyJobs } from "@web/lib/data";
import { formatDay } from "@web/lib/format";
import type { Metadata } from "next";
import NextLink from "next/link";
import { Suspense } from "react";
import { JobGroups } from "./components/job-groups";
import { JobGroupsSkeleton } from "./components/job-groups-skeleton";

export const metadata: Metadata = { title: "My jobs" };

export default function MyJobsPage() {
  return (
    <div className="grid w-full gap-8 min-[1400px]:grid-cols-[minmax(0,1fr)_320px]">
      <div className="flex min-w-0 flex-col gap-6">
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
      <aside aria-label="Coming up" className="hidden min-[1400px]:block">
        <div className="sticky top-6 flex flex-col gap-4">
          <Suspense fallback={null}>
            <ComingUp />
          </Suspense>
          <Card className="gap-2">
            <h2 className="font-semibold">At handover</h2>
            <p className="text-sm text-muted">
              Ask for the customer's{" "}
              <span className="font-mono tabular-nums">4</span>-digit pickup
              code and enter it on the job. That marks it handed over.
            </p>
          </Card>
        </div>
      </aside>
    </div>
  );
}

/** Ready jobs waiting for pickup, then jobs due soonest. */
async function ComingUp() {
  const jobs = (await listMyJobs()).flatMap((g) => g.jobs);
  const pickups = jobs.filter((j) => j.status === "ready" && !j.handedOverAt);
  const due = jobs
    .filter((j) => j.status === "accepted" || j.status === "printing")
    .sort((a, b) => a.readyOn.localeCompare(b.readyOn));
  if (pickups.length === 0 && due.length === 0) return null;

  return (
    <Card className="gap-4">
      {pickups.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="font-semibold">Waiting for pickup</h2>
          {pickups.map((job) => (
            <NextLink
              key={job.id}
              href={`/owner/jobs/${job.id}`}
              className="flex flex-col rounded-lg px-2 py-1.5 -mx-2 text-sm text-foreground no-underline hover:bg-default"
            >
              <span className="truncate font-medium">{job.title}</span>
              <span className="text-muted">
                {job.customer.firstName}
                {job.pickupWindow ? (
                  <>
                    {" · "}
                    <span className="font-mono tabular-nums">
                      {job.pickupWindow}
                    </span>
                  </>
                ) : null}
              </span>
            </NextLink>
          ))}
        </section>
      )}
      {due.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="font-semibold">Due next</h2>
          {due.map((job) => (
            <NextLink
              key={job.id}
              href={`/owner/jobs/${job.id}`}
              className="flex items-center justify-between gap-3 rounded-lg px-2 py-1.5 -mx-2 text-sm text-foreground no-underline hover:bg-default"
            >
              <span className="truncate font-medium">{job.title}</span>
              <span className="shrink-0 font-mono text-muted tabular-nums">
                {formatDay(job.readyOn)}
              </span>
            </NextLink>
          ))}
        </section>
      )}
    </Card>
  );
}
