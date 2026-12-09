import { Alert, Breadcrumbs, Button, Card, Link } from "@heroui/react";
import { notFound, redirect } from "next/navigation";
import { ClaimJobButton } from "@/components/claim-job-button";
import { StatusChip } from "@/components/status-chip";
import {
  getJob,
  getMyOwnerProfile,
  getPickupWindowOptions,
  type Job,
  type OrderStatus,
} from "@/lib/data";
import { formatDateTime, formatDay } from "@/lib/format";
import { CustomerCard } from "./customer-card";
import { HandedOver } from "./handed-over";
import { HandoverCard } from "./handover-card";
import { JobStepper } from "./job-stepper";
import { MarkReadyForm } from "./mark-ready-form";
import { PrintFileCard } from "./print-file-card";
import { ReleaseJob } from "./release-job";
import { StartPrintingButton } from "./start-printing-button";

const lastEventAt = (job: Job, status: OrderStatus) =>
  job.events.findLast((e) => e.status === status)?.at;

/** Status, stepper and the next step for a job in progress. */
async function StatusCard({ job }: { job: Job }) {
  const inProgress = job.status === "claimed" || job.status === "printing";
  const [profile, windows] = inProgress
    ? await Promise.all([getMyOwnerProfile(), getPickupWindowOptions()])
    : [null, []];

  return (
    <Card role="region" aria-labelledby="status-heading" className="gap-4">
      <Card.Header>
        <h2
          id="status-heading"
          tabIndex={-1}
          className="text-[17px] font-semibold"
        >
          Status
        </h2>
      </Card.Header>
      <Card.Content className="gap-4">
        <JobStepper status={job.status} />
        {inProgress && job.expectedReadyOn && (
          <p className="text-[13px] text-muted">
            You told {job.customer.name} it would be ready by{" "}
            <span className="tabular-nums">
              {formatDay(job.expectedReadyOn)}
            </span>
            .
          </p>
        )}
        {job.status === "claimed" && <StartPrintingButton jobId={job.id} />}
        {profile && (
          <MarkReadyForm
            jobId={job.id}
            windows={windows}
            address={profile.address}
            customerName={job.customer.name}
            isPrimary={job.status === "printing"}
          />
        )}
      </Card.Content>
    </Card>
  );
}

/** Not claimed yet: the owner can claim it from here. */
async function OpenJobCard({ job }: { job: Job }) {
  const profile = await getMyOwnerProfile();
  const isPaused = !profile.acceptingJobs;

  return (
    <Card role="region" aria-labelledby="open-heading" className="gap-4">
      <Card.Header>
        <h2 id="open-heading" className="text-[17px] font-semibold">
          Open on the job board
        </h2>
        <Card.Description>
          Pickup in {job.pickupArea}. The customer collects from you once it's
          ready.
        </Card.Description>
      </Card.Header>
      <Card.Content className="gap-4">
        {job.stockMismatch && (
          <Alert status="warning" className="bg-warning-soft">
            <Alert.Indicator />
            <Alert.Content>
              <Alert.Title>{job.stockMismatch}</Alert.Title>
            </Alert.Content>
          </Alert>
        )}
        {isPaused && (
          <p id="claim-blocked" className="text-sm text-muted">
            You're paused, so you can't claim new jobs.{" "}
            <Link href="/owner/profile">Accept new jobs</Link>
          </p>
        )}
        {job.stockMismatch && !isPaused && (
          <p id="claim-blocked" className="text-sm text-muted">
            Add this material and colour to your stock to claim it.{" "}
            <Link href="/owner/profile">Update stock</Link>
          </p>
        )}
        {isPaused || job.stockMismatch ? (
          <Button
            fullWidth
            isDisabled
            variant="secondary"
            aria-describedby="claim-blocked"
          >
            Claim job
          </Button>
        ) : (
          <ClaimJobButton jobId={job.id} title={job.title} fullWidth />
        )}
      </Card.Content>
    </Card>
  );
}

/**
 * Open jobs live under the board (/owner/[id]) and claimed ones under My jobs
 * (/owner/jobs/[id]), so the sidebar marks the right section. A job on the
 * wrong URL, such as one just claimed, redirects to the other.
 */
export async function JobDetail({
  params,
  onBoard = false,
}: {
  params: Promise<{ id: string }>;
  onBoard?: boolean;
}) {
  const { id } = await params;
  const job = await getJob(id);
  if (!job) notFound();

  const isOpen = job.status === "waiting";
  if (isOpen !== onBoard)
    redirect(isOpen ? `/owner/${job.id}` : `/owner/jobs/${job.id}`);
  const claimedAt = lastEventAt(job, "claimed");
  const inProgress = job.status === "claimed" || job.status === "printing";

  return (
    <div>
      <Breadcrumbs className="mb-3">
        {isOpen ? (
          <Breadcrumbs.Item href="/owner">Job board</Breadcrumbs.Item>
        ) : (
          <Breadcrumbs.Item href="/owner/jobs">My jobs</Breadcrumbs.Item>
        )}
        <Breadcrumbs.Item>
          <span className="font-mono tabular-nums">{job.id}</span>
        </Breadcrumbs.Item>
      </Breadcrumbs>

      <div className="mb-7 flex flex-wrap items-center gap-3">
        <h1 className="text-[26px] leading-[1.15] font-semibold tracking-[-0.025em] md:text-[30px]">
          {job.title}
        </h1>
        <StatusChip status={job.status} />
        <span className="grow" />
        <span className="text-[13px] text-muted">
          {isOpen ? (
            <>
              Posted{" "}
              <span className="tabular-nums">
                {formatDateTime(job.createdAt)}
              </span>
            </>
          ) : (
            claimedAt && (
              <>
                Claimed{" "}
                <span className="tabular-nums">
                  {formatDateTime(claimedAt)}
                </span>
              </>
            )
          )}
        </span>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <PrintFileCard job={job} />

        {/* Next step first on narrow screens, beside the file on wide ones */}
        <div className="order-first flex flex-col gap-6 lg:order-none">
          {isOpen && <OpenJobCard job={job} />}
          {job.status === "collected" && <HandedOver job={job} />}
          {(inProgress || job.status === "ready") && <StatusCard job={job} />}
          {job.status === "ready" && (
            <HandoverCard
              jobId={job.id}
              customer={job.customer}
              pickupWindow={job.pickupWindow}
            />
          )}
          {(isOpen || inProgress) && (
            <CustomerCard customer={job.customer} isCollecting={inProgress} />
          )}
          {inProgress && (
            <ReleaseJob
              jobId={job.id}
              title={job.title}
              customerName={job.customer.name}
            />
          )}
        </div>
      </div>
    </div>
  );
}
