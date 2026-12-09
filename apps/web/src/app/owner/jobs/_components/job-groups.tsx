import { Card, Chip } from "@heroui/react";
import { buttonVariants } from "@heroui/styles";
import { EmptyState } from "@heroui-pro/react";
import NextLink from "next/link";
import type { ReactNode } from "react";
import { StatusChip } from "@/components/status-chip";
import { type Job, listMyJobs, type OrderStatus } from "@/lib/data";
import { formatDateTime, formatDay } from "@/lib/format";

/** Most urgent first: the customer may be on the way. */
const GROUPS: { status: OrderStatus; title: string }[] = [
  { status: "ready", title: "Ready to collect" },
  { status: "printing", title: "Printing" },
  { status: "claimed", title: "To print" },
  { status: "collected", title: "Collected" },
];

const nums = (text: string) => (
  <span className="whitespace-nowrap tabular-nums">{text}</span>
);

function lastEventAt(job: Job, status: OrderStatus) {
  return job.events.findLast((e) => e.status === status)?.at;
}

/** The time that matters for each stage. */
function when(job: Job): ReactNode {
  switch (job.status) {
    case "ready":
      return job.pickupWindow ? nums(job.pickupWindow) : "Ready";
    case "printing": {
      const at = lastEventAt(job, "printing");
      return at ? <>Started {nums(formatDateTime(at))}</> : "Printing";
    }
    case "claimed":
      return job.expectedReadyOn ? (
        <>Ready by {nums(formatDay(job.expectedReadyOn))}</>
      ) : (
        "Claimed"
      );
    default: {
      const at = lastEventAt(job, job.status);
      return at ? nums(formatDay(at)) : null;
    }
  }
}

function JobRow({ job }: { job: Job }) {
  const meta = (
    <>
      <span className="whitespace-nowrap">{job.customer.name} ·</span>
      <span className="whitespace-nowrap">{when(job)}</span>
    </>
  );
  return (
    <NextLink
      href={`/owner/jobs/${job.id}`}
      className="flex items-center gap-3 border-b border-border px-4 py-3.5 text-foreground no-underline outline-none last:border-b-0 hover:bg-background focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-inset md:grid md:grid-cols-[minmax(0,2fr)_minmax(0,1.4fr)_8rem_minmax(0,1.8fr)] md:gap-4 md:px-6"
    >
      <span className="flex min-w-0 flex-1 items-center gap-3">
        <span
          aria-hidden="true"
          className="size-10 shrink-0 rounded-[10px] border border-foreground/12"
          style={{ backgroundColor: job.colour.hex }}
        />
        <span className="min-w-0">
          <span className="block truncate font-medium">{job.title}</span>
          <span className="block font-mono text-[13px] text-muted tabular-nums">
            {job.id}
          </span>
          <span className="flex flex-wrap gap-x-1 text-[13px] text-muted md:hidden">
            {meta}
          </span>
        </span>
      </span>
      <span className="hidden md:block">
        {job.material.toUpperCase()} · {job.colour.name} ·{" "}
        {nums(`×${job.quantity}`)}
      </span>
      <span className="shrink-0">
        <StatusChip status={job.status} />
      </span>
      <span className="hidden flex-wrap gap-x-1 text-muted md:flex">
        {meta}
      </span>
    </NextLink>
  );
}

/** Every job this owner holds, grouped by stage. */
export async function JobGroups() {
  const jobs = await listMyJobs();

  if (jobs.length === 0) {
    return (
      <Card>
        <EmptyState>
          <EmptyState.Header>
            <EmptyState.Title>No jobs yet</EmptyState.Title>
            <EmptyState.Description>
              Jobs you claim from the job board appear here.
            </EmptyState.Description>
          </EmptyState.Header>
          <EmptyState.Content>
            <NextLink href="/owner" className={buttonVariants()}>
              Find a job
            </NextLink>
          </EmptyState.Content>
        </EmptyState>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {GROUPS.map(({ status, title }) => {
        const rows = jobs.filter((j) => j.status === status);
        if (rows.length === 0) return null;
        const headingId = `group-${status}`;
        return (
          <Card
            key={status}
            role="region"
            aria-labelledby={headingId}
            className="gap-0 overflow-hidden p-0"
          >
            <Card.Header className="flex-row items-center gap-2 border-b border-border px-4 py-4 md:px-6">
              <Card.Title id={headingId}>{title}</Card.Title>
              <Chip size="sm" variant="soft">
                <Chip.Label className="tabular-nums">
                  {rows.length}
                  <span className="sr-only">
                    {rows.length === 1 ? " job" : " jobs"}
                  </span>
                </Chip.Label>
              </Chip>
            </Card.Header>
            {rows.map((job) => (
              <JobRow key={job.id} job={job} />
            ))}
          </Card>
        );
      })}
    </div>
  );
}
