import {
  buttonVariants,
  Card,
  Link,
  ProgressBar,
  Skeleton,
} from "@heroui/react";
import type {
  Colour,
  Material,
  OwnerOnboarding,
  OwnerProfile,
} from "@web/lib/data";
import { getOnboarding, getOrderOptions, getOwnerProfile } from "@web/lib/data";
import { Check, CircleCheck, Clock, MapPin, Package } from "lucide-react";
import type { Metadata } from "next";
import NextLink from "next/link";
import { redirect } from "next/navigation";
import { type ReactNode, Suspense } from "react";
import { FilamentForm } from "./_components/filament-form";
import { GoLiveCard } from "./_components/go-live-card";
import { PickupForm } from "./_components/pickup-form";
import { PrinterForm } from "./_components/printer-form";

export const metadata: Metadata = { title: "Print for people near you" };

const SETUP_STEPS = ["printer", "filament", "pickup"] as const;
type SetupStep = (typeof SETUP_STEPS)[number];

const STEP_COPY: Record<
  SetupStep,
  { title: string; help: string; active: string; cta: string }
> = {
  printer: {
    title: "Your printer",
    help: "We use its build volume to send you only models that fit.",
    active: "We use its build volume to send you only models that fit.",
    cta: "Add printer",
  },
  filament: {
    title: "Filament in stock",
    help: "Materials and colours you have on the shelf now.",
    active:
      "You'll only get requests for materials and colours you have now. Update this when a spool runs out.",
    cta: "Add filament",
  },
  pickup: {
    title: "Pickup area",
    help: "Where customers collect from you.",
    active:
      "Customers collect from you in person. We use this to sort you by distance.",
    cta: "Add pickup area",
  },
};

type Props = { searchParams: Promise<{ step?: string | string[] }> };

export default function OnboardingPage({ searchParams }: Props) {
  return (
    <div className="mx-auto flex w-full max-w-[880px] flex-col gap-8">
      <Suspense fallback={<OnboardingSkeleton />}>
        <Onboarding searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Onboarding({ searchParams }: Props) {
  const { step: raw } = await searchParams;
  const step = typeof raw === "string" ? raw : undefined;
  const [state, profile, options] = await Promise.all([
    getOnboarding(),
    getOwnerProfile(),
    getOrderOptions(),
  ]);

  if (step === "live") {
    if (!state.acceptingJobs) redirect("/owner/onboarding");
    return <LiveConfirmation profile={profile} materials={options.materials} />;
  }

  const active = SETUP_STEPS.find((s) => s === step);

  // The full palette isn't exposed yet: offer the colours customers can order
  // plus any the owner already stocks.
  const palette = new Map<string, Colour>();
  for (const c of options.colours) palette.set(c.id, c);
  for (const s of profile.stock)
    for (const c of s.colours) if (!palette.has(c.id)) palette.set(c.id, c);

  /** After saving a step, go to the next one still to do, or back to the overview. */
  const nextHref = (current: SetupStep) => {
    const next = SETUP_STEPS.find((s) => s !== current && !state[s]);
    return next ? `/owner/onboarding?step=${next}` : "/owner/onboarding";
  };

  const forms: Record<SetupStep, ReactNode> = {
    printer: (
      <PrinterForm
        printer={profile.printer}
        buildVolumeMm={profile.buildVolumeMm}
        next={nextHref("printer")}
      />
    ),
    filament: (
      <FilamentForm
        materials={options.materials}
        stock={profile.stock}
        palette={[...palette.values()]}
        next={nextHref("filament")}
      />
    ),
    pickup: (
      <PickupForm
        postalCode={profile.postalCode}
        area={state.pickup ? profile.area : ""}
        areas={options.areas}
        next={nextHref("pickup")}
      />
    ),
  };

  return (
    <>
      {!active && <Intro />}
      <section aria-labelledby="setup-h" className="flex flex-col gap-4">
        <div className="flex items-baseline justify-between gap-4">
          {active ? (
            <h1
              id="setup-h"
              className="text-[26px] leading-[1.15] font-semibold tracking-[-0.025em] md:text-[30px]"
            >
              Set up three things
            </h1>
          ) : (
            <h2
              id="setup-h"
              className="text-xl font-semibold tracking-[-0.02em]"
            >
              Set up three things
            </h2>
          )}
          <span className="text-sm text-muted">
            {active ? (
              <DoneCount state={state} />
            ) : (
              <>
                About <span className="font-mono tabular-nums">3</span> minutes
              </>
            )}
          </span>
        </div>
        <div className="flex flex-col gap-1.5">
          <ProgressBar
            aria-label="Setup progress"
            value={state.doneCount}
            maxValue={3}
            valueLabel={`${state.doneCount} of 3 done`}
            size="sm"
          >
            <ProgressBar.Track>
              <ProgressBar.Fill />
            </ProgressBar.Track>
          </ProgressBar>
          {!active && (
            <p className="text-[13px] text-muted">
              <DoneCount state={state} />
            </p>
          )}
        </div>

        {SETUP_STEPS.map((s, i) =>
          s === active ? (
            <Card key={s} className="gap-5">
              <div className="flex items-start gap-4">
                <StepBadge state="active" n={i + 1} />
                <div>
                  <h2 className="text-lg font-semibold">
                    {STEP_COPY[s].title}
                  </h2>
                  <p className="mt-0.5 text-sm text-muted">
                    {STEP_COPY[s].active}
                  </p>
                </div>
              </div>
              <div className="md:pl-12">{forms[s]}</div>
            </Card>
          ) : (
            <StepRow
              key={s}
              step={s}
              n={i + 1}
              done={state[s]}
              summary={summary(s, profile, options.materials)}
              showHelp={!active}
            />
          ),
        )}
      </section>

      <GoLiveCard
        canGoLive={state.canGoLive}
        acceptingJobs={state.acceptingJobs}
        area={profile.area}
      />
    </>
  );
}

function Intro() {
  const points = [
    {
      icon: Package,
      title: "Only requests you can print",
      text: "You get a request only if your printer fits every model and you have every material and colour in stock.",
    },
    {
      icon: Clock,
      title: "You decide",
      text: "Each request goes to up to 3 owners and waits 24 hours. The first to accept gets it.",
    },
    {
      icon: MapPin,
      title: "Collected from you",
      text: "Customers collect with a 4-digit code. They see your area until you accept, then your pickup postal code. Never your street or unit.",
    },
  ];
  return (
    <section aria-labelledby="intro-h" className="flex flex-col gap-5">
      <div>
        <h1
          id="intro-h"
          className="text-[28px] leading-[1.1] font-semibold tracking-[-0.03em] md:text-[34px]"
        >
          Print for people near you
        </h1>
        <p className="mt-2.5 text-[17px] text-default-soft-foreground">
          Use your printer to make models for people in your area. You choose
          which requests to accept.
        </p>
      </div>
      <ul className="grid gap-6 md:grid-cols-3">
        {points.map(({ icon: Icon, title, text }) => (
          <li key={title} className="flex flex-col gap-2">
            <Icon aria-hidden="true" className="size-[22px] text-muted" />
            <h2 className="text-[15px] font-semibold">{title}</h2>
            <p className="text-sm text-default-soft-foreground">{text}</p>
          </li>
        ))}
      </ul>
      <p className="rounded-xl bg-default-soft px-4 py-3 text-sm text-default-soft-foreground">
        You stay a customer too. Your Saved, Cart and Orders in the app don't
        change, and you're never offered as a printer for your own requests.
      </p>
    </section>
  );
}

function DoneCount({ state }: { state: OwnerOnboarding }) {
  return (
    <>
      <span className="font-mono tabular-nums">{state.doneCount}</span> of{" "}
      <span className="font-mono tabular-nums">3</span> done
    </>
  );
}

function StepBadge({
  state,
  n,
}: {
  state: "done" | "active" | "todo";
  n: number;
}) {
  if (state === "done")
    return (
      <span
        aria-hidden="true"
        className="flex size-8 shrink-0 items-center justify-center rounded-full bg-success-soft text-success-soft-foreground"
      >
        <Check className="size-4" strokeWidth={2.25} />
      </span>
    );
  return (
    <span
      aria-hidden="true"
      className={
        state === "active"
          ? "flex size-8 shrink-0 items-center justify-center rounded-full bg-accent font-mono text-sm text-accent-foreground"
          : "flex size-8 shrink-0 items-center justify-center rounded-full border border-field-border font-mono text-sm text-default-soft-foreground"
      }
    >
      {n}
    </span>
  );
}

function StepRow({
  step,
  n,
  done,
  summary,
  showHelp,
}: {
  step: SetupStep;
  n: number;
  done: boolean;
  summary: string;
  showHelp: boolean;
}) {
  const copy = STEP_COPY[step];
  const href = `/owner/onboarding?step=${step}`;
  return (
    <Card className="flex-row items-center gap-4">
      <StepBadge state={done ? "done" : "todo"} n={n} />
      <div className="min-w-0 flex-1">
        <h3 className="font-semibold">{copy.title}</h3>
        <p
          className={
            done
              ? "mt-0.5 text-sm text-default-soft-foreground"
              : "mt-0.5 text-sm text-muted"
          }
        >
          {done
            ? summary
            : showHelp
              ? `Not set up. ${copy.help}`
              : "Not set up"}
        </p>
      </div>
      {done ? (
        <NextLink
          href={href}
          aria-label={`Edit ${copy.title.toLowerCase()}`}
          className={buttonVariants({ variant: "ghost" })}
        >
          Edit
        </NextLink>
      ) : (
        <NextLink
          href={href}
          className={buttonVariants({ variant: "outline" })}
        >
          {copy.cta}
        </NextLink>
      )}
    </Card>
  );
}

function summary(
  step: SetupStep,
  profile: OwnerProfile,
  materials: Material[],
) {
  if (step === "printer") {
    const [w, d, h] = profile.buildVolumeMm;
    return `${profile.printer} · ${w} × ${d} × ${h} mm`;
  }
  if (step === "filament")
    return profile.stock
      .filter((s) => s.colours.length > 0)
      .map((s) => {
        const name =
          materials.find((m) => m.id === s.material)?.name ?? s.material;
        const n = s.colours.length;
        return `${name} (${n} ${n === 1 ? "colour" : "colours"})`;
      })
      .join(" · ");
  return `${profile.area} · ${profile.postalCode}`;
}

function LiveConfirmation({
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
    <Card className="flex-row items-start gap-4">
      <span
        aria-hidden="true"
        className="flex size-9 shrink-0 items-center justify-center rounded-full bg-success-soft text-success-soft-foreground"
      >
        <CircleCheck className="size-[18px]" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-4">
        <div>
          <h1 className="text-lg font-semibold">You're accepting requests</h1>
          <p className="mt-1 max-w-[620px] text-default-soft-foreground">
            Customers near {profile.area} can now pick you when every model fits{" "}
            <span className="font-mono tabular-nums">
              {w} × {d} × {h} mm
            </span>{" "}
            and uses {materials} in the colours you stock. Each request waits 24
            hours, and the first owner to accept gets it.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <NextLink href="/owner" className={buttonVariants()}>
            Go to Requests
          </NextLink>
          <Link href="/owner/profile">Edit filament in stock</Link>
        </div>
      </div>
    </Card>
  );
}

function OnboardingSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-4">
      <Skeleton className="h-9 w-72 rounded-lg" />
      <Skeleton className="h-1.5 w-full rounded-full" />
      {[0, 1, 2].map((i) => (
        <Card key={i} className="flex-row items-center gap-4">
          <Skeleton className="size-8 shrink-0 rounded-full" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-40 rounded-lg" />
            <Skeleton className="h-4 w-64 max-w-full rounded-lg" />
          </div>
          <Skeleton className="h-11 w-32 rounded-xl" />
        </Card>
      ))}
    </div>
  );
}
