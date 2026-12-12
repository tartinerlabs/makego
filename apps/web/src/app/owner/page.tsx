import { Chip, Link } from "@heroui/react";
import {
  getJob,
  getOnboarding,
  getOwnerProfile,
  getReadyOnOptions,
  getRequest,
  listRequests,
} from "@web/lib/data";
import type { Metadata } from "next";
import { Suspense } from "react";
import { AcceptedBanner } from "./_components/accepted-banner";
import { RequestBoard } from "./_components/request-board";
import { RequestsSkeleton } from "./_components/requests-skeleton";

export const metadata: Metadata = { title: "Requests" };

export default function RequestsPage({ searchParams }: PageProps<"/owner">) {
  return (
    <>
      <div className="mb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-[26px] leading-[1.15] font-semibold tracking-[-0.025em] md:text-[30px]">
            Requests
          </h1>
          <Suspense fallback={null}>
            <AcceptingStatus />
          </Suspense>
        </div>
        <p className="mt-1 text-sm text-muted md:mt-1.5 md:text-[15px]">
          Customers near you chose you for these. The first owner to accept gets
          the job.
        </p>
      </div>
      <Suspense fallback={<RequestsSkeleton />}>
        <RequestsData searchParams={searchParams} />
      </Suspense>
    </>
  );
}

/** "Accepting requests", or "Not accepting requests" with a way to turn it on. */
async function AcceptingStatus() {
  const { acceptingJobs, canGoLive } = await getOnboarding();
  if (acceptingJobs)
    return (
      <Chip color="success" variant="soft">
        Accepting requests
      </Chip>
    );
  return (
    <span className="flex items-center gap-3">
      <Chip variant="soft">Not accepting requests</Chip>
      <Link href={canGoLive ? "/owner/profile" : "/owner/onboarding"}>
        {canGoLive ? "Turn on" : "Finish setup"}
      </Link>
    </span>
  );
}

const one = (v: string | string[] | undefined) =>
  typeof v === "string" ? v : undefined;

async function RequestsData({
  searchParams,
}: Pick<PageProps<"/owner">, "searchParams">) {
  const params = await searchParams;
  const acceptedId = one(params.accepted);
  const declinedId = one(params.declined);

  const [requests, profile, setup, accepted, acceptedRequest, declined] =
    await Promise.all([
      listRequests(),
      getOwnerProfile(),
      getOnboarding(),
      acceptedId ? getJob(acceptedId) : null,
      acceptedId ? getRequest(acceptedId) : null,
      declinedId ? getRequest(declinedId) : null,
    ]);
  const open = requests.filter((r) => r.state === "open");
  const readyOn = Object.fromEntries(
    await Promise.all(
      open.map(async (r) => [r.id, await getReadyOnOptions(r.id)] as const),
    ),
  );
  const showAccepted =
    accepted &&
    accepted.status !== "released" &&
    accepted.status !== "cancelled";

  return (
    <div className="flex flex-col gap-4">
      {showAccepted && (
        <AcceptedBanner
          job={accepted}
          clearedOwners={acceptedRequest?.clearedOwners ?? 0}
          postalCode={profile.postalCode}
        />
      )}
      <RequestBoard
        // Remount when the URL's declined request changes, so the undo bar follows it
        key={declinedId ?? ""}
        requests={requests}
        acceptingJobs={profile.acceptingJobs}
        canGoLive={setup.canGoLive}
        declined={
          declined?.state === "declined"
            ? { id: declined.id, title: declined.title }
            : undefined
        }
        readyOn={readyOn}
        postalCode={profile.postalCode}
        ownerArea={profile.area}
        now={Date.now()}
      />
    </div>
  );
}
