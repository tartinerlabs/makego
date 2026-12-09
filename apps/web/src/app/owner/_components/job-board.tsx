"use client";

import { Button, buttonVariants, Card } from "@heroui/react";
import { EmptyState, Segment } from "@heroui-pro/react";
import Link from "next/link";
import { type ReactNode, useState } from "react";
import { ClaimJobButton } from "@/components/claim-job-button";
import type { Job } from "@/lib/data/types";
import { formatDimensions, formatMinutes } from "@/lib/format";
import { BoardHeader } from "./board-header";

type Filter = "match" | "all";

export type BoardJob = Job & { postedAgo: string };

export function JobBoard({
  jobs,
  area,
  acceptingJobs,
}: {
  jobs: BoardJob[];
  area: string;
  acceptingJobs: boolean;
}) {
  const [filter, setFilter] = useState<Filter>("match");
  const subtitle = `Open print jobs. Claim one and the customer collects from you in ${area}.`;

  if (!acceptingJobs) {
    return (
      <>
        <BoardHeader subtitle={subtitle} />
        <BoardEmpty
          icon={<path d="M9 6v12M15 6v12" />}
          title="You’re paused"
          body="New jobs won’t show here while Accept new jobs is off. Jobs you’ve already claimed aren’t affected."
        >
          <Link href="/owner/profile" className={buttonVariants()}>
            Accept new jobs
          </Link>
        </BoardEmpty>
      </>
    );
  }

  const matches = jobs.filter((j) => !j.stockMismatch);
  const shown = filter === "all" ? jobs : matches;
  const missing = jobs.length - matches.length;

  return (
    <>
      <BoardHeader subtitle={subtitle}>
        <Segment
          aria-label="Filter jobs"
          size="lg"
          selectedKey={filter}
          onSelectionChange={(key) =>
            setFilter(key === "all" ? "all" : "match")
          }
        >
          <Segment.Item id="match">
            Matches my stock
            <span className="text-muted tabular-nums">{matches.length}</span>
          </Segment.Item>
          <Segment.Item id="all">
            All open
            <span className="text-muted tabular-nums">{jobs.length}</span>
          </Segment.Item>
        </Segment>
      </BoardHeader>

      {shown.length > 0 ? (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(340px,100%),1fr))] gap-4">
          {shown.map((job) => (
            <JobCard key={job.id} job={job} area={area} />
          ))}
        </div>
      ) : jobs.length > 0 ? (
        <BoardEmpty
          icon={<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" />}
          title="Nothing matches your stock right now"
          body={
            <>
              <span className="tabular-nums">{missing}</span> open{" "}
              {missing === 1 ? "job needs" : "jobs need"} materials or colours
              you don’t have. Add them to your stock, or check back later.
            </>
          }
        >
          <Button onPress={() => setFilter("all")}>Show all open jobs</Button>
          <Link
            href="/owner/profile"
            className={buttonVariants({ variant: "outline" })}
          >
            Update stock
          </Link>
        </BoardEmpty>
      ) : (
        <BoardEmpty
          icon={<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" />}
          title="No open jobs right now"
          body="New jobs from customers near you show up here. Check back later."
        />
      )}
    </>
  );
}

function JobCard({ job, area }: { job: BoardJob; area: string }) {
  const grams = job.gramsEach * job.quantity;
  const minutes = job.minutesEach * job.quantity;
  const spec = (
    <>
      {job.material.toUpperCase()} · {job.colour.name} ·{" "}
      <span className="tabular-nums">×{job.quantity}</span>
    </>
  );

  return (
    <Card className="group/card gap-4">
      <Card.Header className="flex-row items-start gap-3.5">
        <span
          aria-hidden="true"
          className="size-10 shrink-0 rounded-[10px] border border-border"
          style={{ backgroundColor: job.colour.hex }}
        />
        <div className="min-w-0 grow">
          <Card.Title>{job.title}</Card.Title>
          <Card.Description>{spec}</Card.Description>
        </div>
        <span className="text-[13px] whitespace-nowrap text-muted tabular-nums">
          {job.postedAgo}
        </span>
      </Card.Header>

      <Card.Content className="justify-end gap-4">
        {job.stockMismatch && (
          <p className="flex items-center gap-1.5 text-[13px] text-warning">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              className="shrink-0"
            >
              <path d="M12 4l9 16H3z" />
              <path d="M12 10v4M12 17h.01" />
            </svg>
            {job.stockMismatch}
          </p>
        )}

        <div className="flex flex-wrap gap-x-4 gap-y-1 rounded-[10px] bg-background px-3 py-2.5 text-[13px] text-default-soft-foreground tabular-nums group-has-[[data-claim-taken]]/card:hidden">
          <span>{grams} g</span>
          <span>{formatMinutes(minutes)}</span>
          <span>{formatDimensions(job.file.dimensionsMm)}</span>
        </div>
      </Card.Content>

      <Card.Footer className="grid grid-cols-2 gap-2">
        <Link
          href={`/owner/jobs/${job.id}`}
          className={buttonVariants({
            variant: "outline",
            fullWidth: true,
            className: "group-has-[[data-claim-taken]]/card:hidden",
          })}
        >
          Details
        </Link>
        <div className="flex group-has-[[data-claim-taken]]/card:col-span-2">
          {job.stockMismatch ? (
            <Button
              fullWidth
              isDisabled
              variant="secondary"
              aria-label={`Claim ${job.title}`}
            >
              Claim job
            </Button>
          ) : (
            <ClaimJobButton
              jobId={job.id}
              title={job.title}
              fullWidth
              summary={
                <>
                  {spec} ·{" "}
                  <span className="tabular-nums">
                    {grams} g · {formatMinutes(minutes)}
                  </span>
                </>
              }
              customerName={job.customer.name}
              area={area}
            />
          )}
        </div>
      </Card.Footer>
    </Card>
  );
}

function BoardEmpty({
  icon,
  title,
  body,
  children,
}: {
  icon: ReactNode;
  title: string;
  body: ReactNode;
  children?: ReactNode;
}) {
  return (
    <Card className="p-0">
      <EmptyState size="lg">
        <EmptyState.Header>
          <EmptyState.Media variant="icon">
            <svg
              width="26"
              height="26"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              {icon}
            </svg>
          </EmptyState.Media>
          <EmptyState.Title>{title}</EmptyState.Title>
          <EmptyState.Description className="max-w-[380px]">
            {body}
          </EmptyState.Description>
        </EmptyState.Header>
        {children && (
          <EmptyState.Content className="flex-row gap-2">
            {children}
          </EmptyState.Content>
        )}
      </EmptyState>
    </Card>
  );
}
