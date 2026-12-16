import { Alert, Breadcrumbs, Card } from "@heroui/react";
import { StatusChip } from "@web/components/status-chip";
import { getJob, getOwnerProfile, getPickupWindowOptions } from "@web/lib/data";
import type { Job } from "@web/lib/data/types";
import { formatDateTime, formatDay, formatSgd } from "@web/lib/format";
import { notFound } from "next/navigation";
import { ChangePickupForm } from "./change-pickup-form";
import { CustomerCard } from "./customer-card";
import { FilesCard } from "./files-card";
import { HandoverCard } from "./handover-card";
import { JobStepper } from "./job-stepper";
import { LinesCard } from "./lines-card";
import { MarkReadyForm } from "./mark-ready-form";
import { PrintedChecklist } from "./printed-checklist";
import { ReleaseJob } from "./release-job";
import { StartPrintingButton } from "./start-printing-button";

const nums = (text: string) => (
  <span className="font-mono tabular-nums">{text}</span>
);

/** Steps, the printed checklist and the next step for a job still running. */
async function StatusCard({ job }: { job: Job }) {
  const { customer } = job;
  const inProgress = job.status === "accepted" || job.status === "printing";
  const waitingPickup =
    job.status === "ready" && !job.handedOverAt && !!job.pickupWindow;
  const [profile, windows] =
    job.status === "printing"
      ? await Promise.all([getOwnerProfile(), getPickupWindowOptions()])
      : [null, waitingPickup ? await getPickupWindowOptions() : []];
  const modelsLeft = job.lines.filter(
    (l) => !job.printedLineIds.includes(l.id),
  ).length;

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
        <JobStepper steps={job.steps} />

        {inProgress && job.readyOn && (
          <p className="text-[13px] text-muted">
            You told {customer.firstName} it would be ready by{" "}
            {nums(formatDay(job.readyOn))}.
          </p>
        )}
        {job.quote && (
          <div className="text-sm">
            Your total: {nums(formatSgd(job.quote.totalCents))}
            {job.quote.note && (
              <p className="mt-1 text-[13px] text-muted">
                Your note to the customer: {job.quote.note}
              </p>
            )}
          </div>
        )}
        {job.status === "accepted" && <StartPrintingButton jobId={job.id} />}
        {inProgress && (
          <PrintedChecklist
            jobId={job.id}
            lines={job.lines}
            printedLineIds={job.printedLineIds}
          />
        )}
        {profile && (
          <MarkReadyForm
            jobId={job.id}
            windows={windows}
            postalCode={profile.postalCode}
            customerName={customer.firstName}
            modelCount={job.models}
            modelsLeft={modelsLeft}
          />
        )}

        {waitingPickup && job.pickupWindow && (
          <>
            <p className="text-sm text-default-soft-foreground">
              Ready to collect. {customer.firstName} has your pickup window,{" "}
              {nums(job.pickupWindow)}.
            </p>
            <ChangePickupForm
              jobId={job.id}
              windows={windows}
              currentWindow={job.pickupWindow}
              customerName={customer.firstName}
            />
          </>
        )}
        {job.status === "ready" && job.handedOverAt && (
          <Alert status="success">
            <Alert.Indicator />
            <Alert.Content>
              <Alert.Title>
                Handed over at {nums(formatDateTime(job.handedOverAt))}
              </Alert.Title>
              <Alert.Description>
                Waiting for {customer.firstName} to confirm they collected{" "}
                {job.pieces === 1 ? (
                  "it"
                ) : (
                  <>all {nums(String(job.pieces))} pieces</>
                )}
                .
              </Alert.Description>
            </Alert.Content>
          </Alert>
        )}
        {job.status === "collected" && job.collectedAt && (
          <p className="text-sm text-default-soft-foreground">
            {customer.firstName} confirmed collection on{" "}
            {nums(formatDateTime(job.collectedAt))}.
          </p>
        )}
      </Card.Content>
    </Card>
  );
}

/** Released by this owner, or cancelled by the customer: the order is closed for them. */
function EndedCard({ job }: { job: Job }) {
  const { customer } = job;
  const isReleased = job.status === "released";
  const endedAt = isReleased ? job.release?.at : job.cancelledAt;

  return (
    <Card role="region" aria-labelledby="status-heading" className="gap-3.5">
      <Card.Header>
        <h2
          id="status-heading"
          tabIndex={-1}
          className="text-[17px] font-semibold"
        >
          {isReleased
            ? "You released this order"
            : `${customer.firstName} cancelled this order`}
        </h2>
        <Card.Description>
          {isReleased
            ? `${customer.firstName} is choosing new makers. You won't be asked for this order again.`
            : "Stop printing. The order is closed and nothing is handed over."}
        </Card.Description>
      </Card.Header>
      <Card.Content className="gap-3.5">
        {isReleased && job.release && (
          <div className="rounded-[10px] bg-background px-3.5 py-3 text-sm">
            <div className="text-[13px] text-muted">Your reason</div>
            {job.release.reason}
          </div>
        )}
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 border-t border-separator pt-3.5 text-sm">
          <dt className="text-muted">Customer</dt>
          <dd className="text-right">{customer.name}</dd>
          <dt className="text-muted">Accepted</dt>
          <dd className="text-right">{nums(formatDateTime(job.acceptedAt))}</dd>
          {endedAt && (
            <>
              <dt className="text-muted">
                {isReleased ? "Released" : "Cancelled"}
              </dt>
              <dd className="text-right">{nums(formatDateTime(endedAt))}</dd>
            </>
          )}
          <dt className="text-muted">Chat deleted</dt>
          <dd className="text-right">
            {job.chatDeletesOn
              ? nums(formatDay(job.chatDeletesOn))
              : "Kept for the dispute"}
          </dd>
        </dl>
      </Card.Content>
    </Card>
  );
}

/** One accepted order, from the owner's side. */
export async function JobDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const job = await getJob(id);
  if (!job) notFound();

  const ended = job.status === "released" || job.status === "cancelled";
  const inProgress = job.status === "accepted" || job.status === "printing";

  return (
    <div>
      <Breadcrumbs className="mb-3">
        <Breadcrumbs.Item href="/owner/jobs">My jobs</Breadcrumbs.Item>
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
          {nums(String(job.models))} {job.models === 1 ? "model" : "models"} ·{" "}
          {nums(String(job.pieces))} {job.pieces === 1 ? "piece" : "pieces"} ·
          Accepted {nums(formatDateTime(job.acceptedAt))}
        </span>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-6">
          <LinesCard job={job} />
          {/* Files stay with the owner only while the order is theirs */}
          {!ended && <FilesCard files={job.files} lines={job.lines} />}
        </div>

        {/* Next step first on narrow screens, beside the order on wide ones */}
        <div className="order-first flex min-w-0 flex-col gap-6 lg:order-none">
          {ended ? <EndedCard job={job} /> : <StatusCard job={job} />}
          {(inProgress || (job.status === "ready" && !job.handedOverAt)) && (
            <HandoverCard
              jobId={job.id}
              firstName={job.customer.firstName}
              pieces={job.pieces}
              isOpen={job.status === "ready"}
            />
          )}
          <CustomerCard job={job} />
          {inProgress && (
            <ReleaseJob
              jobId={job.id}
              models={job.models}
              firstName={job.customer.firstName}
            />
          )}
        </div>
      </div>
    </div>
  );
}
