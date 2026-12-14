import { Card, Chip } from "@heroui/react";
import { buttonVariants } from "@heroui/styles";
import { EmptyState } from "@heroui-pro/react";
import { StatusChip } from "@web/components/status-chip";
import { type Job, listMyJobs } from "@web/lib/data";
import { formatDateTime, formatDay } from "@web/lib/format";
import { ClipboardList } from "lucide-react";
import NextLink from "next/link";
import type { ReactNode } from "react";

const nums = (text: string) => (
  <span className="whitespace-nowrap font-mono tabular-nums">{text}</span>
);

/** One model shows its material, colour and quantity; several show counts. */
function spec(job: Job): ReactNode {
  const [line] = job.lines;
  if (job.lines.length === 1 && line)
    return (
      <>
        {line.material.toUpperCase()} · {line.colour.name} ·{" "}
        {nums(`×${line.quantity}`)}
      </>
    );
  return (
    <>
      {nums(String(job.models))} models · {nums(String(job.pieces))}{" "}
      {job.pieces === 1 ? "piece" : "pieces"}
    </>
  );
}

/** The time that matters for each stage. */
function when(job: Job): ReactNode {
  switch (job.status) {
    case "ready":
      if (job.handedOverAt)
        return <>Handed over {nums(formatDateTime(job.handedOverAt))}</>;
      return job.pickupWindow ? nums(job.pickupWindow) : "Ready";
    case "printing":
      return job.printingAt ? (
        <>Started {nums(formatDateTime(job.printingAt))}</>
      ) : (
        "Printing"
      );
    case "accepted":
      return job.readyOn ? (
        <>Ready by {nums(formatDay(job.readyOn))}</>
      ) : (
        "Accepted"
      );
    case "collected":
      return job.collectedAt ? nums(formatDay(job.collectedAt)) : null;
    case "released":
      return job.release ? (
        <>Released {nums(formatDay(job.release.at))}</>
      ) : (
        "Released"
      );
    case "cancelled":
      return job.cancelledAt ? (
        <>Cancelled {nums(formatDay(job.cancelledAt))}</>
      ) : (
        "Cancelled"
      );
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
      className="flex items-center gap-3 border-b border-separator px-4 py-3.5 text-foreground no-underline outline-none last:border-b-0 hover:bg-background focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-inset lg:grid lg:grid-cols-[minmax(0,2.4fr)_minmax(0,1.6fr)_minmax(0,1.4fr)_minmax(0,1.6fr)] lg:gap-4 lg:px-6"
    >
      <span className="flex min-w-0 flex-1 items-center gap-3">
        <span
          aria-hidden="true"
          className="size-10 shrink-0 rounded-[10px] border border-foreground/12"
          style={{ backgroundColor: job.lines[0]?.colour.hex }}
        />
        <span className="min-w-0">
          <span className="flex items-center gap-2">
            <span className="truncate font-medium">{job.title}</span>
            {job.unread > 0 && (
              <Chip size="sm" color="accent" variant="soft">
                <Chip.Label className="tabular-nums">
                  {job.unread} unread
                </Chip.Label>
              </Chip>
            )}
          </span>
          <span className="block font-mono text-[13px] text-muted tabular-nums">
            {job.id}
          </span>
          <span className="flex flex-wrap gap-x-1 text-[13px] text-muted lg:hidden">
            {meta}
          </span>
        </span>
      </span>
      <span className="hidden lg:block">{spec(job)}</span>
      <span className="shrink-0">
        <StatusChip status={job.status} />
      </span>
      <span className="hidden flex-wrap gap-x-1 text-muted lg:flex">
        {meta}
      </span>
    </NextLink>
  );
}

/** Every job this owner accepted, grouped by stage. */
export async function JobGroups() {
  const groups = await listMyJobs();

  if (groups.length === 0) {
    return (
      <Card>
        <EmptyState>
          <EmptyState.Header>
            <EmptyState.Media variant="icon">
              <ClipboardList />
            </EmptyState.Media>
            <EmptyState.Title>No jobs yet</EmptyState.Title>
            <EmptyState.Description>
              Requests you accept show up here, from printing to handover.
            </EmptyState.Description>
          </EmptyState.Header>
          <EmptyState.Content>
            <NextLink href="/owner" className={buttonVariants()}>
              Open requests
            </NextLink>
          </EmptyState.Content>
        </EmptyState>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {groups.map((group) => {
        const headingId = `group-${group.key}`;
        return (
          <Card
            key={group.key}
            role="region"
            aria-labelledby={headingId}
            className="gap-0 overflow-hidden p-0"
          >
            <Card.Header className="flex-row items-center gap-2 border-b border-separator px-4 py-4 md:px-6">
              <Card.Title id={headingId}>{group.title}</Card.Title>
              <span className="font-mono text-muted tabular-nums">
                {group.jobs.length}
                <span className="sr-only">
                  {group.jobs.length === 1 ? " job" : " jobs"}
                </span>
              </span>
            </Card.Header>
            {group.jobs.map((job) => (
              <JobRow key={job.id} job={job} />
            ))}
          </Card>
        );
      })}
    </div>
  );
}
