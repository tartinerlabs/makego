import { Card, Link } from "@heroui/react";
import { buttonVariants } from "@heroui/styles";
import NextLink from "next/link";
import {
  getMyOwnerProfile,
  type Job,
  listJobBoard,
  listMyJobs,
} from "@/lib/data";
import { formatDateTime } from "@/lib/format";

/** Collected: the handover is done and the address is private again. */
export async function HandedOver({ job }: { job: Job }) {
  const [profile, myJobs, board] = await Promise.all([
    getMyOwnerProfile(),
    listMyJobs(),
    listJobBoard(),
  ]);
  const collectedAt = job.events.findLast((e) => e.status === "collected")?.at;
  const firstName = job.customer.name.split(" ")[0];
  const active = myJobs.filter((j) =>
    ["claimed", "printing", "ready"].includes(j.status),
  );
  const allPrinting = active.every((j) => j.status === "printing");
  const matching = board.filter((j) => !j.stockMismatch).length;

  return (
    <div className="flex flex-col gap-4">
      <Card
        role="status"
        aria-labelledby="done-heading"
        className="items-center gap-2.5 px-4 py-6 text-center"
      >
        <span className="flex size-14 items-center justify-center rounded-full bg-success-soft text-success-soft-foreground">
          <svg
            width="28"
            height="28"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M5 12l5 5L20 7" />
          </svg>
        </span>
        <h2
          id="done-heading"
          tabIndex={-1}
          className="text-[22px] leading-[1.15] font-semibold tracking-[-0.025em]"
        >
          Handed over
        </h2>
        <p className="text-default-soft-foreground">
          {job.customer.name} collected the {job.title}
          {collectedAt && (
            <>
              {" "}
              at{" "}
              <span className="tabular-nums">
                {formatDateTime(collectedAt)}
              </span>
            </>
          )}
          . The code matched.
        </p>
        <p className="text-[13px] text-muted">
          {firstName} can no longer see your address.
        </p>
      </Card>

      <dl className="grid grid-cols-2 gap-3">
        <Card className="gap-0 px-4 py-3.5">
          <dt className="text-[13px] text-muted">Prints on MakeGo</dt>
          <dd className="text-[22px] font-medium tabular-nums">
            {profile.printsDone}
          </dd>
        </Card>
        <Card className="gap-0 px-4 py-3.5">
          <dt className="text-[13px] text-muted">Still to do</dt>
          <dd className="text-[22px] font-medium">
            <span className="tabular-nums">{active.length}</span>{" "}
            <span className="text-sm font-normal text-muted">
              {active.length > 0 && allPrinting ? "printing" : "active"}
            </span>
          </dd>
        </Card>
      </dl>

      <div className="flex flex-col gap-2">
        <NextLink
          href="/owner"
          className={buttonVariants({ fullWidth: true, size: "lg" })}
        >
          <span className="tabular-nums">
            Find another job
            {matching > 0 && ` · ${matching} match your stock`}
          </span>
        </NextLink>
        <NextLink
          href="/owner/jobs"
          className={buttonVariants({
            variant: "outline",
            fullWidth: true,
            size: "lg",
          })}
        >
          Back to my jobs
        </NextLink>
      </div>

      <p className="text-center text-sm text-default-soft-foreground">
        Something went wrong at handover?{" "}
        <Link isDisabled aria-describedby="report-soon">
          Report a problem
        </Link>{" "}
        <span id="report-soon" className="text-muted">
          (coming soon)
        </span>
      </p>
    </div>
  );
}
