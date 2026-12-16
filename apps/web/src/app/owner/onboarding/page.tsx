import { buttonVariants, Card, ProgressBar, Skeleton } from "@heroui/react";
import type {
  Colour,
  Material,
  OwnerOnboarding,
  OwnerProfile,
} from "@web/lib/data";
import {
  getOnboarding,
  getOrderOptions,
  getOwnerProfile,
  getPrinterModels,
  getPrinterPhotos,
} from "@web/lib/data";
import { formatSgd } from "@web/lib/format";
import { Check, Clock, MapPin, Package } from "lucide-react";
import type { Metadata } from "next";
import Image, { type StaticImageData } from "next/image";
import NextLink from "next/link";
import { type ReactNode, Suspense } from "react";
import cup from "../../(marketing)/models/cup.webp";
import organiser from "../../(marketing)/models/organiser.webp";
import planter from "../../(marketing)/models/planter.webp";
import shelf from "../../(marketing)/models/shelf.webp";
import vase from "../../(marketing)/models/vase.webp";
import { FilamentForm } from "./components/filament-form";
import { GoLiveCard } from "./components/go-live-card";
import { PickupForm } from "./components/pickup-form";
import { PricesForm } from "./components/prices-form";
import { PrinterForm } from "./components/printer-form";
import { PrintersList } from "./components/printers-list";
import { ProfileForm } from "./components/profile-form";

export const metadata: Metadata = { title: "Print for people near you" };

const SETUP_STEPS = [
  "profile",
  "printers",
  "filament",
  "pickup",
  "prices",
] as const;
type SetupStep = (typeof SETUP_STEPS)[number];

const STEP_COPY: Record<
  SetupStep,
  { title: string; help: string; active: string; cta: string }
> = {
  profile: {
    title: "About you",
    help: "Your name, experience and hours.",
    active:
      "Customers see your name, experience and hours. Your business details and phone stay with Tinkroo.",
    cta: "Add your details",
  },
  printers: {
    title: "Your printers",
    help: "Each printer's size and a photo of it. We use the size to send you only models that fit.",
    active:
      "Add every printer you'll use, with a photo of each. A request comes to you if it fits any one of them.",
    cta: "Add printers",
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
  prices: {
    title: "Your prices",
    help: "Your guide when you price an order. Customers only see the one total you give.",
    active:
      "Your guide when you price an order. Customers don't see these rates, only the one total you give when you accept. Change them any time in Profile.",
    cta: "Add prices",
  },
};

type Props = {
  searchParams: Promise<{
    step?: string | string[];
    /** A printer id to edit, or "new". */
    printer?: string | string[];
    /** "profile" when opened from the Profile page, to go back there. */
    from?: string | string[];
  }>;
};

export default function OnboardingPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<OnboardingSkeleton />}>
      <Onboarding searchParams={searchParams} />
    </Suspense>
  );
}

async function Onboarding({ searchParams }: Props) {
  const params = await searchParams;
  const one = (v?: string | string[]) =>
    typeof v === "string" ? v : undefined;
  // Old links say "printer"
  const step = one(params.step) === "printer" ? "printers" : one(params.step);
  const printerParam = one(params.printer);
  const fromProfile = one(params.from) === "profile";
  const [state, profile, options, printerModels] = await Promise.all([
    getOnboarding(),
    getOwnerProfile(),
    getOrderOptions(),
    getPrinterModels(),
  ]);

  const active = SETUP_STEPS.find((s) => s === step);

  // The full palette isn't exposed yet: offer the colours customers can order
  // plus any the Maker already stocks.
  const palette = new Map<string, Colour>();
  for (const c of options.colours) palette.set(c.id, c);
  for (const s of profile.stock)
    for (const c of s.colours) if (!palette.has(c.id)) palette.set(c.id, c);

  /** After saving a step, go to the next one still to do, or back to the overview. */
  const nextHref = (current: SetupStep) => {
    const next = SETUP_STEPS.find((s) => s !== current && !state[s]);
    return next ? `/owner/onboarding?step=${next}` : "/owner/onboarding";
  };
  const cancelHref = fromProfile ? "/owner/profile" : "/owner/onboarding";

  const editing =
    printerParam === "new" || profile.printers.length === 0
      ? "new"
      : profile.printers.find((p) => p.id === printerParam);
  // The full photos only for the printer being edited
  const savedPhotos =
    editing && editing !== "new"
      ? ((await getPrinterPhotos(editing.id)) ?? undefined)
      : undefined;
  const printersHref = fromProfile
    ? "/owner/profile"
    : "/owner/onboarding?step=printers";

  const forms: Record<SetupStep, ReactNode> = {
    profile: (
      <ProfileForm
        profile={profile.profile}
        next={fromProfile ? "/owner/profile" : nextHref("profile")}
        cancelHref={cancelHref}
      />
    ),
    printers: editing ? (
      <PrinterForm
        // A fresh form for each printer
        key={editing === "new" ? "new" : editing.id}
        printer={editing === "new" ? undefined : editing}
        savedPhotos={savedPhotos}
        models={printerModels}
        next={printersHref}
        cancelHref={profile.printers.length > 0 ? printersHref : cancelHref}
      />
    ) : (
      <div className="flex flex-col gap-5">
        <PrintersList printers={profile.printers} />
        <div>
          <NextLink
            href={nextHref("printers")}
            className={buttonVariants({ variant: "primary" })}
          >
            Done
          </NextLink>
        </div>
      </div>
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
        savedPostalCode={profile.savedPostalCode}
        area={state.pickup ? profile.area : ""}
        areas={options.areas}
        next={nextHref("pickup")}
      />
    ),
    prices: (
      <PricesForm
        materials={profile.stock
          .filter((s) => s.colours.length > 0)
          .map((s) => ({
            id: s.material,
            name:
              options.materials.find((m) => m.id === s.material)?.name ??
              s.material,
          }))}
        prices={profile.prices}
        next={nextHref("prices")}
      />
    ),
  };

  /** The first step still to do: its card gets the primary button. */
  const nextStep = SETUP_STEPS.find((s) => !state[s]);
  const progress = (
    <ProgressBar
      aria-label="Setup progress"
      value={state.doneCount}
      maxValue={5}
      valueLabel={`${state.doneCount} of 5 done`}
    >
      <ProgressBar.Track className="h-2 rounded-full bg-separator">
        <ProgressBar.Fill />
      </ProgressBar.Track>
    </ProgressBar>
  );
  const goLive = (
    <GoLiveCard
      canGoLive={state.canGoLive}
      acceptingJobs={state.acceptingJobs}
      area={profile.area}
      // How they'll hear about requests, once they're about to go live
      emailAlerts={
        state.canGoLive || active === "prices" ? profile.emailAlerts : null
      }
    />
  );

  if (!active)
    return (
      <div className="mx-auto flex w-full max-w-[1120px] flex-col gap-14 md:pt-4">
        <Intro />
        <section aria-labelledby="setup-h" className="flex flex-col gap-5">
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <h2
                id="setup-h"
                className="text-[26px] leading-[1.1] font-extrabold tracking-[-0.025em] md:text-[30px]"
              >
                Set up five things
              </h2>
              <span className="text-[15px] text-muted">
                About <span className="font-mono tabular-nums">5</span> minutes
                · <DoneCount state={state} />
              </span>
            </div>
            {progress}
          </div>
          <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {SETUP_STEPS.map((s, i) => (
              <li key={s} className="flex">
                <StepCard
                  step={s}
                  n={i + 1}
                  done={state[s]}
                  isNext={s === nextStep}
                  summary={summary(s, profile, options.materials)}
                  todo={s === "printers" ? photosNeeded(profile) : undefined}
                />
              </li>
            ))}
          </ul>
          {goLive}
        </section>
      </div>
    );

  return (
    <div className="mx-auto flex w-full max-w-[800px] flex-col gap-4 md:pt-4">
      <div className="mb-3 flex flex-col gap-3.5">
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
          <h1
            id="setup-h"
            className="text-[32px] leading-[1.05] font-extrabold tracking-[-0.03em] md:text-[44px]"
          >
            Set up five things
          </h1>
          <span className="pb-1 text-[15px] text-muted">
            <DoneCount state={state} />
          </span>
        </div>
        {progress}
      </div>

      {SETUP_STEPS.map((s, i) =>
        s === active ? (
          <Card key={s} className="gap-6 border-2 border-foreground p-5 md:p-7">
            <div className="flex items-start gap-4">
              <StepBadge state="active" n={i + 1} />
              <div>
                <h2 className="text-[22px] font-bold tracking-[-0.01em]">
                  {STEP_COPY[s].title}
                </h2>
                <p className="mt-1 text-[15px] text-muted">
                  {STEP_COPY[s].active}
                </p>
              </div>
            </div>
            <div className="md:pl-[52px]">{forms[s]}</div>
          </Card>
        ) : (
          <StepRow
            key={s}
            step={s}
            n={i + 1}
            done={state[s]}
            summary={summary(s, profile, options.materials)}
            todo={s === "printers" ? photosNeeded(profile) : undefined}
          />
        ),
      )}

      <div className="mt-2">{goLive}</div>
    </div>
  );
}

const COLLAGE: {
  src: StaticImageData;
  className: string;
}[] = [
  {
    src: shelf,
    className: "top-6 left-[122px] size-[220px] rotate-[4deg] rounded-3xl",
  },
  {
    src: cup,
    className: "top-24 left-0 size-[170px] -rotate-[9deg] rounded-[22px]",
  },
  {
    src: vase,
    className: "top-[130px] left-[304px] size-40 rotate-[9deg] rounded-[22px]",
  },
  {
    src: organiser,
    className:
      "top-[270px] left-[70px] size-[150px] -rotate-[4deg] rounded-[20px]",
  },
  {
    src: planter,
    className:
      "top-[288px] left-[236px] size-[140px] rotate-[6deg] rounded-[20px]",
  },
];

function Intro() {
  const points = [
    {
      icon: Package,
      title: "Only requests you can print",
      text: (
        <>
          Every model fits one of your printers, in a material and colour you
          stock.
        </>
      ),
    },
    {
      icon: Clock,
      title: "You decide",
      text: (
        <>
          Each request goes to up to{" "}
          <span className="font-mono tabular-nums">3</span> makers and waits{" "}
          <span className="font-mono tabular-nums">24</span> hours. The first to
          accept gets it.
        </>
      ),
    },
    {
      icon: MapPin,
      title: "Collected from you",
      text: (
        <>
          Customers collect with a{" "}
          <span className="font-mono tabular-nums">4</span>-digit code. They see
          your area, then your postal code after you accept. Never your street
          or unit.
        </>
      ),
    },
  ];
  return (
    <section
      aria-labelledby="intro-h"
      className="grid items-center gap-12 lg:grid-cols-[minmax(0,1fr)_480px]"
    >
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-3.5">
          <h1
            id="intro-h"
            className="text-[36px] leading-[1.05] font-extrabold tracking-[-0.03em] md:text-[52px]"
          >
            Print for people near you
          </h1>
          <p className="text-[17px] text-muted md:text-[19px]">
            Makers are people near you with a 3D printer. You print, they
            collect.
          </p>
        </div>
        <ul className="flex flex-col gap-3.5">
          {points.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex items-start gap-3.5">
              <span
                aria-hidden="true"
                className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-separator bg-surface"
              >
                <Icon className="size-[22px] text-foreground" />
              </span>
              <span>
                <span className="block font-semibold">{title}</span>
                <span className="block text-[15px] text-muted">{text}</span>
              </span>
            </li>
          ))}
        </ul>
        <p className="rounded-[14px] bg-default-soft px-4 py-3.5 text-[15px] text-default-soft-foreground">
          You stay a customer too. Your Saved, Cart and Orders in the app don't
          change, and you're never offered as a maker for your own requests.
        </p>
      </div>
      <div aria-hidden="true" className="relative hidden h-[460px] lg:block">
        {COLLAGE.map(({ src, className }) => (
          <Image
            key={src.src}
            src={src}
            alt=""
            sizes="220px"
            className={`absolute object-cover shadow-[0_14px_34px_rgb(28_25_23/0.18)] ${className}`}
          />
        ))}
      </div>
    </section>
  );
}

function DoneCount({ state }: { state: OwnerOnboarding }) {
  return (
    <>
      <span className="font-mono tabular-nums">{state.doneCount}</span> of{" "}
      <span className="font-mono tabular-nums">5</span> done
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
        className="flex size-9 shrink-0 items-center justify-center rounded-full bg-success-soft text-success-soft-foreground"
      >
        <Check className="size-[18px]" strokeWidth={2.5} />
      </span>
    );
  return (
    <span
      aria-hidden="true"
      className={
        state === "active"
          ? "flex size-9 shrink-0 items-center justify-center rounded-full bg-accent font-mono text-base font-bold text-accent-foreground"
          : "flex size-9 shrink-0 items-center justify-center rounded-full bg-default-soft font-mono text-base font-bold text-default-soft-foreground"
      }
    >
      {n}
    </span>
  );
}

const EDIT_LINK =
  "flex h-11 shrink-0 items-center px-3 font-semibold text-link hover:text-[#9a3412]";

/** One step on the overview, in the three-column grid. */
function StepCard({
  step,
  n,
  done,
  isNext,
  summary,
  todo,
}: {
  step: SetupStep;
  n: number;
  done: boolean;
  /** The first step still to do gets the primary button. */
  isNext: boolean;
  summary: string;
  /** Shown instead of "Not set up" when the step is started but not done. */
  todo?: string;
}) {
  const copy = STEP_COPY[step];
  const href = `/owner/onboarding?step=${step}`;
  return (
    <Card className="flex-1 gap-4 p-6">
      <StepBadge state={done ? "done" : isNext ? "active" : "todo"} n={n} />
      <div className="flex flex-1 flex-col gap-1">
        <h3 className="text-[19px] font-bold">{copy.title}</h3>
        <p
          className={
            done
              ? "text-[15px] text-default-soft-foreground"
              : "text-[15px] text-muted"
          }
        >
          {done ? summary : (todo ?? `Not set up. ${copy.help}`)}
        </p>
      </div>
      {done ? (
        <NextLink
          href={href}
          aria-label={`Edit ${copy.title.toLowerCase()}`}
          className={`${EDIT_LINK} -ml-3 self-start`}
        >
          Edit
        </NextLink>
      ) : (
        <NextLink
          href={href}
          className={`${buttonVariants({ variant: isNext ? "primary" : "outline" })} self-start`}
        >
          {copy.cta}
        </NextLink>
      )}
    </Card>
  );
}

/** A step above or below the one being edited. */
function StepRow({
  step,
  n,
  done,
  summary,
  todo,
}: {
  step: SetupStep;
  n: number;
  done: boolean;
  summary: string;
  /** Shown instead of "Not set up" when the step is started but not done. */
  todo?: string;
}) {
  const copy = STEP_COPY[step];
  const href = `/owner/onboarding?step=${step}`;
  return (
    <Card className="flex-row items-center gap-4 px-6 py-5">
      <StepBadge state={done ? "done" : "todo"} n={n} />
      <div className="min-w-0 flex-1">
        <h2 className="text-[17px] font-semibold">{copy.title}</h2>
        <p
          className={
            done
              ? "mt-0.5 text-[15px] text-default-soft-foreground"
              : "mt-0.5 text-[15px] text-muted"
          }
        >
          {done ? summary : (todo ?? "Not set up")}
        </p>
      </div>
      {done ? (
        <NextLink
          href={href}
          aria-label={`Edit ${copy.title.toLowerCase()}`}
          className={EDIT_LINK}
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
  if (step === "profile") {
    const p = profile.profile;
    if (!p) return "";
    return [
      p.displayName,
      p.kind === "business" ? "Registered business" : "Individual",
      p.yearsExperience !== undefined &&
        `${p.yearsExperience} ${p.yearsExperience === 1 ? "year" : "years"} printing`,
    ]
      .filter(Boolean)
      .join(" · ");
  }
  if (step === "printers")
    return profile.printers
      .map(
        (p) =>
          p.nickname ||
          (p.brand === "Other" ? p.model : `${p.brand} ${p.model}`),
      )
      .join(" · ");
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
  if (step === "pickup") return `${profile.area} · ${profile.postalCode}`;
  const prices = profile.prices;
  if (!prices) return "";
  return [
    `Min ${formatSgd(prices.minOrderCents)}`,
    `Setup ${formatSgd(prices.setupFeeCents)}`,
    ...Object.entries(prices.perGramCents).map(
      ([id, cents = 0]) =>
        `${materials.find((m) => m.id === id)?.name ?? id} ${formatSgd(cents)}/g`,
    ),
  ].join(" · ");
}

/** Printers added without a photo, if any. */
function photosNeeded(profile: OwnerProfile) {
  const missing = profile.printers.filter((p) => !p.photos?.printer);
  if (missing.length === 0) return undefined;
  const names = missing
    .map(
      (p) =>
        p.nickname || (p.brand === "Other" ? p.model : `${p.brand} ${p.model}`),
    )
    .join(", ");
  return `Add a photo of each printer. Still needed: ${names}.`;
}

function OnboardingSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-4">
      <Skeleton className="h-9 w-72 rounded-lg" />
      <Skeleton className="h-1.5 w-full rounded-full" />
      {[0, 1, 2, 3, 4].map((i) => (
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
