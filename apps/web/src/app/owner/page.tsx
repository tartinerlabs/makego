import { buttonVariants, Card, Chip, Link } from "@heroui/react";
import type { Material, OwnerProfile } from "@web/lib/data";
import {
  getJob,
  getOnboarding,
  getOrderOptions,
  getOwnerProfile,
  getReadyOnOptions,
  getRequest,
  listRequests,
} from "@web/lib/data";
import { Check } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import NextLink from "next/link";
import { Suspense } from "react";
import organiser from "../(marketing)/models/organiser.webp";
import vase from "../(marketing)/models/vase.webp";
import { AcceptedBanner } from "./components/accepted-banner";
import { AlertsBar } from "./components/alert-settings";
import { RequestBoard } from "./components/request-board";
import { RequestsSkeleton } from "./components/requests-skeleton";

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
          Customers near you chose you for these. The first maker to accept gets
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
  const justLive = one(params.live) === "1";

  const [
    requests,
    profile,
    setup,
    options,
    accepted,
    acceptedRequest,
    declined,
  ] = await Promise.all([
    listRequests(),
    getOwnerProfile(),
    getOnboarding(),
    getOrderOptions(),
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
      {justLive && profile.acceptingJobs && (
        <LiveBanner profile={profile} materials={options.materials} />
      )}
      {profile.acceptingJobs && <AlertsBar emailAlerts={profile.emailAlerts} />}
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
        prices={profile.prices}
        now={Date.now()}
      />
    </div>
  );
}

/** Shown once, right after setup turns on Accept new requests. */
function LiveBanner({
  profile,
  materials: all,
}: {
  profile: OwnerProfile;
  materials: Material[];
}) {
  const [w, d, h] = profile.buildVolumeMm;
  const materials = new Intl.ListFormat("en-GB", {
    type: "disjunction",
  }).format(
    profile.stock
      .filter((s) => s.colours.length > 0)
      .map((s) => all.find((m) => m.id === s.material)?.name ?? s.material),
  );
  return (
    <Card
      role="status"
      className="flex-col gap-5 p-6 sm:flex-row sm:items-center sm:gap-7 md:px-7"
    >
      <div aria-hidden="true" className="relative h-[120px] w-[168px] shrink-0">
        <Image
          src={vase}
          alt=""
          sizes="88px"
          className="absolute top-3.5 left-1.5 size-[88px] -rotate-[8deg] rounded-[18px] object-cover shadow-[0_14px_34px_rgb(28_25_23/0.18)]"
        />
        <Image
          src={organiser}
          alt=""
          sizes="88px"
          className="absolute top-1.5 left-[74px] size-[88px] rotate-[7deg] rounded-[18px] object-cover shadow-[0_14px_34px_rgb(28_25_23/0.18)]"
        />
        <span className="absolute top-[74px] left-[62px] flex size-10 items-center justify-center rounded-full bg-foreground text-background ring-4 ring-surface">
          <Check className="size-5" strokeWidth={2.5} />
        </span>
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <h2 className="text-[26px] leading-[1.1] font-extrabold tracking-[-0.025em]">
          You're accepting requests
        </h2>
        <p className="max-w-[640px] text-muted">
          Customers near {profile.area} can now pick you when every model fits{" "}
          <span className="font-mono tabular-nums">
            {w} × {d} × {h} mm
          </span>{" "}
          and uses {materials} in the colours you stock. Each request waits{" "}
          <span className="font-mono tabular-nums">24</span> hours, and the
          first maker to accept gets it.
        </p>
      </div>
      <NextLink
        href="/owner"
        className={`${buttonVariants({ variant: "outline" })} shrink-0 self-start sm:self-center`}
      >
        Dismiss
      </NextLink>
    </Card>
  );
}
