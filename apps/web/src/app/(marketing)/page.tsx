import { Accordion, buttonVariants, Card } from "@heroui/react";
import brand from "@repo/brand";
import { BrandLogo } from "@web/components/brand-logo";
import { StatusChip } from "@web/components/status-chip";
import type { OrderStatus } from "@web/lib/data/types";
import {
  Bell,
  Check,
  ChevronRight,
  Circle,
  CircleCheck,
  Eye,
  EyeOff,
  Hand,
  MapPin,
  MessageCircle,
  MonitorSmartphone,
  Package,
  Tag,
  Wallet,
} from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import type { ReactNode } from "react";
import { HowItWorks } from "./components/how-it-works";
import { Reveal } from "./components/reveal";
import { SiteHeader } from "./components/site-header";
import { Waitlist } from "./components/waitlist";
import headphones from "./models/headphones.webp";
import planter from "./models/planter.webp";
import shelf from "./models/shelf.webp";
import stand from "./models/stand.webp";

/** Links here scroll to the waitlist with the maker role picked (see Waitlist). */
const MAKER_ANCHOR = "become-maker";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  title: { absolute: `${brand.name}: 3D prints from makers near you` },
  description:
    "Save a model from Printables, MakerWorld or Thingiverse, send it to up to three makers nearby, and collect the print with a 4-digit code. Join the waitlist.",
};

const WRAP = "mx-auto w-full max-w-7xl px-6";
const SECTION = "scroll-mt-16 py-16 md:py-24";
const H2 = "text-3xl font-bold tracking-tight text-balance md:text-4xl";
const INTRO = "max-w-2xl text-lg text-muted text-pretty";

const HERO_MODELS = [
  { src: planter, name: "A printed planter", label: "Planter" },
  { src: stand, name: "A printed phone stand", label: "Phone stand" },
  { src: shelf, name: "A printed hex wall shelf", label: "Hex wall shelf" },
  {
    src: headphones,
    name: "A printed headphone stand",
    label: "Headphone stand",
  },
];

const STEPS = [
  {
    title: "Share a model to the app",
    body: "Found something on Printables, MakerWorld or Thingiverse? Tap your phone's Share button to save it. Add saved models to your cart and set the material, colour and quantity for each.",
  },
  {
    title: "Pick up to 3 Makers nearby",
    body: "Makers are listed by distance. Your whole cart goes out as one request, and the first Maker to accept takes it. If nobody accepts within 24 hours, the request expires and you can choose again.",
  },
  {
    title: "Collect with a 4-digit code",
    body: "Chat with your Maker in the app, with text and photos. When your order is ready, pick it up and show your code. Self-collect only for now.",
  },
];

const STATUSES: OrderStatus[] = [
  "requested",
  "accepted",
  "printing",
  "ready",
  "collected",
];

const MAKER_POINTS: { icon: ReactNode; title: string; body: string }[] = [
  {
    icon: <Wallet />,
    title: "Earn from your printer",
    body: `You set one price for each order. Customers pay ${brand.name} a S$ 1.30 service fee on top, so you keep your full price. It reaches your bank 2 working days after the customer collects.`,
  },
  {
    icon: <Package />,
    title: "Check each job before you accept",
    body: "Each request links to the model and lists the material, colour and quantity. Check it fits your printer, then accept or decline.",
  },
  {
    icon: <Hand />,
    title: "You choose what to take",
    body: "Accept or decline whole orders, never single items. If plans change after accepting, release the order with a reason. You confirm the price before you print.",
  },
  {
    icon: <MonitorSmartphone />,
    title: "Set up on the web in minutes",
    body: "Add your printer and build volume, the filament you stock, and the postal code where people collect.",
  },
  {
    icon: <Bell />,
    title: "Alerts where you already look",
    body: "New requests arrive by email, on by default. Browser notifications are there if you want them.",
  },
];

const FAQS: { q: string; a: string }[] = [
  {
    q: "Do I need to know anything about 3D printing?",
    a: "No. Pick a model you like and choose a material, colour and quantity. Your Maker does the printing, and you can message them with text and photos if you have a question.",
  },
  {
    q: "What if no Maker accepts my request?",
    a: "A request expires after 24 hours if no Maker accepts it. You can then send it again and choose up to 5 Makers this time.",
  },
  {
    q: "How much will a print cost?",
    a: "Pricing isn't set yet. Your Maker will always confirm the price before printing starts, and nothing is paid to join the waitlist.",
  },
  {
    q: "How do I get my print?",
    a: "You collect it from your Maker. Once they accept, you'll see their postal code, and at handover they check your 4-digit collection code. Delivery isn't offered yet.",
  },
  // On hold until printer verification (the connector) returns; Makers fill
  // in a form for now. Reword before restoring: the connector will also start
  // jobs a Maker has claimed, so "never sends it commands" is no longer true.
  // {
  //   q: "What does Verified mean?",
  //   a: `Verified means ${brand.name} has seen that maker’s printer working. Makers whose printer can’t be checked yet can still take requests, and show Not verified. Before you pick one, the app tells you what that means. Verified isn’t a promise about print quality.`,
  // },
  // {
  //   q: "As a maker, do I need to verify my printer?",
  //   a: `No. You can take requests without it. If your printer is supported, connect it to get the Verified badge. ${brand.name} only reads your printer’s status and never sends it commands, and your printer password stays at home.`,
  // },
  {
    q: "How do Makers get paid?",
    a: `You set one total when you accept an order. The customer pays it up front, plus a S$ 1.30 service fee that ${brand.name} keeps. Your full total is paid to your bank 2 working days after pickup.`,
  },
  {
    q: "As a Maker, who comes to collect, and what do they see?",
    a: "The customer whose order you accepted. Before you accept, they see only your area and rough distance. After you accept, they see your pickup postal code, never your street or unit number, and you see their first name. At handover, you check their 4-digit collection code.",
  },
  {
    q: "What if a print fails or isn't right?",
    a: "You can message your Maker in the app with text and photos. If the print looks different from the model, include a photo so they can see the issue.",
  },
  {
    q: `Where will ${brand.name} be available?`,
    a: "It starts in Singapore and is built to open in more places. Join the waitlist and we'll email you when it opens in your area.",
  },
];

const PRIVACY = [
  {
    icon: <EyeOff />,
    title: "Before a Maker accepts",
    rows: [
      {
        who: "You see the Maker's",
        what: "Area and rough distance, while you choose",
      },
      { who: "The Maker sees your", what: "Area and rough distance" },
    ],
  },
  {
    icon: <Eye />,
    title: "After a Maker accepts",
    rows: [
      {
        who: "You see the Maker's",
        what: "Pickup postal code. Never a street or unit number.",
      },
      { who: "The Maker sees your", what: "First name" },
    ],
  },
];

export default function MarketingPage() {
  return (
    <div className="flex min-h-full flex-col bg-background text-foreground">
      <a
        href="#main"
        className={`${buttonVariants()} sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-4 focus:z-50`}
      >
        Skip to content
      </a>
      <SiteHeader />
      <main id="main" tabIndex={-1} className="outline-none">
        {/* Hero */}
        <section aria-labelledby="hero-h" className="py-16 md:py-24">
          <div className={`${WRAP} grid items-center gap-12 lg:grid-cols-2`}>
            <div className="flex flex-col gap-6">
              <span className="flex items-center gap-2 text-muted text-sm">
                <MapPin aria-hidden="true" className="size-4" />
                Starting in Singapore
              </span>
              <h1
                id="hero-h"
                className="font-bold text-4xl tracking-tight text-balance md:text-5xl"
              >
                Get 3D models printed by someone near you
              </h1>
              <p className={INTRO}>
                Save a model from Printables, MakerWorld or Thingiverse to the
                app. Send it to up to three Makers nearby. Collect the finished
                part with a 4-digit code. You don't need a printer, or to know
                how one works.
              </p>
              <div>
                <a href="#waitlist" className={buttonVariants({ size: "lg" })}>
                  Join the waitlist
                </a>
              </div>
              <ul className="flex flex-wrap gap-x-6 gap-y-2 text-muted text-sm">
                {[
                  "iOS and Android app",
                  "Makers set up on the web",
                  "Nothing to pay now",
                ].map((point) => (
                  <li key={point} className="flex items-center gap-2">
                    <Check aria-hidden="true" className="size-4 text-success" />
                    {point}
                  </li>
                ))}
              </ul>
            </div>
            <HeroVisual />
          </div>
        </section>

        {/* Things people print */}
        <section aria-labelledby="prints-h" className="pb-16 md:pb-24">
          <div className={`${WRAP} flex flex-col gap-6`}>
            <h2 id="prints-h" className="font-semibold text-lg">
              Everyday things, printed nearby
            </h2>
            <ul className="grid grid-cols-2 gap-4 md:grid-cols-4">
              {HERO_MODELS.map((m, i) => (
                <li key={m.name}>
                  <Reveal
                    delay={i * 0.08}
                    className="group flex flex-col gap-2"
                  >
                    <div className="overflow-hidden rounded-2xl">
                      <Image
                        src={m.src}
                        alt=""
                        unoptimized
                        className="aspect-square w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                      />
                    </div>
                    <span className="text-muted text-sm">{m.label}</span>
                  </Reveal>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* How it works */}
        <section
          id="how"
          aria-labelledby="how-h"
          className={`${SECTION} bg-surface`}
        >
          <div className={`${WRAP} flex flex-col gap-12`}>
            <div className="flex flex-col gap-4">
              <h2 id="how-h" className={H2}>
                From a link on your phone to a part in your hand
              </h2>
              <p className={INTRO}>
                The model comes from a designer on a site you already browse. A
                Maker near you prints it. {brand.name} connects the two and owns
                no printers.
              </p>
            </div>
            <Reveal>
              <HowItWorks
                steps={STEPS.map((step, i) => ({
                  ...step,
                  visual: <StepVisual step={i} />,
                }))}
              />
            </Reveal>
            <div className="flex flex-col gap-3">
              <h3 className="font-semibold">Every order shows where it is</h3>
              <ol
                aria-label="Order status, in order"
                className="flex flex-wrap items-center gap-2"
              >
                {STATUSES.map((s, i) => (
                  <li key={s}>
                    <Reveal
                      delay={i * 0.12}
                      className="flex items-center gap-2"
                    >
                      <StatusChip status={s} />
                      {i < STATUSES.length - 1 ? (
                        <ChevronRight
                          aria-hidden="true"
                          className="size-4 text-muted"
                        />
                      ) : null}
                    </Reveal>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* Makers */}
        <section id="makers" aria-labelledby="makers-h" className={SECTION}>
          <div className={`${WRAP} grid items-start gap-12 lg:grid-cols-2`}>
            <div className="flex flex-col gap-6">
              <h2 id="makers-h" className={H2}>
                Your printer, printing for people down the road
              </h2>
              <p className={INTRO}>
                Makers are people near you with a 3D printer. If you have one,
                you can print orders for people in your area, on your terms. Set
                up on the website, then switch on Accept new requests when
                you're ready.
              </p>
              <div className="flex flex-col items-start gap-2">
                <a
                  href={`#${MAKER_ANCHOR}`}
                  className={buttonVariants({ variant: "outline", size: "lg" })}
                >
                  Join as a Maker
                </a>
                <span className="text-muted text-sm">
                  One account: Makers can order prints too
                </span>
              </div>
              <Reveal delay={0.1}>
                <MakerRequestPreview />
              </Reveal>
            </div>
            <ul className="flex flex-col gap-6">
              {MAKER_POINTS.map((p, i) => (
                <li key={p.title}>
                  <Reveal delay={i * 0.06} className="flex items-start gap-4">
                    <span
                      aria-hidden="true"
                      className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-surface-secondary text-muted [&>svg]:size-5"
                    >
                      {p.icon}
                    </span>
                    <div className="flex flex-col gap-1">
                      <h3 className="font-semibold text-lg">{p.title}</h3>
                      <p className="text-muted">{p.body}</p>
                    </div>
                  </Reveal>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Privacy */}
        <section
          id="privacy"
          aria-labelledby="privacy-h"
          className={`${SECTION} bg-surface`}
        >
          <div className={`${WRAP} flex flex-col gap-12`}>
            <div className="flex flex-col gap-4">
              <h2 id="privacy-h" className={H2}>
                No street addresses. Ever.
              </h2>
              <p className={INTRO}>
                Makers get your first name. You get their postal code once they
                accept. Each side sees what the job needs, when it needs it.
              </p>
            </div>
            <div className="grid gap-6 md:grid-cols-2">
              {PRIVACY.map((col, i) => (
                <Reveal key={col.title} delay={i * 0.1}>
                  <Card variant="secondary" className="h-full">
                    <Card.Header className="flex-row items-center gap-2">
                      <span
                        aria-hidden="true"
                        className="text-muted [&>svg]:size-5"
                      >
                        {col.icon}
                      </span>
                      <Card.Title>{col.title}</Card.Title>
                    </Card.Header>
                    <Card.Content>
                      <dl className="flex flex-col gap-4">
                        {col.rows.map((r) => (
                          <div key={r.who} className="flex flex-col gap-1">
                            <dt className="font-semibold">{r.who}</dt>
                            <dd className="text-muted">{r.what}</dd>
                          </div>
                        ))}
                      </dl>
                    </Card.Content>
                  </Card>
                </Reveal>
              ))}
            </div>
            <ul className="grid gap-4 md:grid-cols-2">
              <li className="flex items-start gap-3">
                <Tag
                  aria-hidden="true"
                  className="size-5 shrink-0 text-muted"
                />
                <span className="text-muted">
                  <strong className="font-semibold text-foreground">
                    Price.
                  </strong>{" "}
                  Your Maker confirms it before printing. Nothing is paid now.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <MessageCircle
                  aria-hidden="true"
                  className="size-5 shrink-0 text-muted"
                />
                <span className="text-muted">
                  <strong className="font-semibold text-foreground">
                    Chat and photos.
                  </strong>{" "}
                  Deleted 7 days after the handover is complete.
                </span>
              </li>
            </ul>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" aria-labelledby="faq-h" className={SECTION}>
          <div className={`${WRAP} grid items-start gap-8 lg:grid-cols-3`}>
            <h2 id="faq-h" className={H2}>
              Questions, answered plainly
            </h2>
            <Reveal className="lg:col-span-2">
              <Accordion variant="surface">
                {FAQS.map((f) => (
                  <Accordion.Item key={f.q}>
                    <Accordion.Heading>
                      <Accordion.Trigger>
                        {f.q}
                        <Accordion.Indicator />
                      </Accordion.Trigger>
                    </Accordion.Heading>
                    <Accordion.Panel>
                      <Accordion.Body>{f.a}</Accordion.Body>
                    </Accordion.Panel>
                  </Accordion.Item>
                ))}
              </Accordion>
            </Reveal>
          </div>
        </section>

        {/* Waitlist */}
        <section
          id="waitlist"
          aria-labelledby="waitlist-h"
          className={`${SECTION} bg-surface-secondary`}
        >
          <span id={MAKER_ANCHOR} className="block scroll-mt-16" />
          <div className={`${WRAP} grid items-start gap-12 lg:grid-cols-2`}>
            <div className="flex flex-col gap-6">
              <h2 id="waitlist-h" className={H2}>
                Get in before it opens near you
              </h2>
              <p className={INTRO}>
                Tell us which side you're on and where to reach you. It opens in
                Singapore first.
              </p>
              <div className="flex flex-col gap-3">
                <h3 className="font-semibold">After you join</h3>
                <ol className="flex flex-col gap-3">
                  {[
                    `We email you when ${brand.name} opens near you.`,
                    "Customers get a link to the app for iOS or Android.",
                    "Makers get a link to the Maker website to add a printer, filament and pickup postal code.",
                  ].map((text, i) => (
                    <li key={text} className="flex items-start gap-3">
                      <span
                        aria-hidden="true"
                        className="flex size-6 shrink-0 items-center justify-center rounded-full bg-surface font-semibold text-sm tabular-nums"
                      >
                        {i + 1}
                      </span>
                      <span className="text-muted">{text}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
            <Reveal delay={0.1}>
              <Waitlist />
            </Reveal>
          </div>
        </section>
      </main>

      <footer className="border-t border-separator">
        <div
          className={`${WRAP} flex flex-wrap items-start justify-between gap-8 py-12`}
        >
          <div className="flex flex-col gap-2">
            <BrandLogo />
            <span className="text-muted text-sm">
              Made around the corner. Starting in Singapore.
            </span>
          </div>
          <nav aria-label="Legal" className="flex gap-6 text-sm">
            <a href="/privacy" className="text-link hover:underline">
              Privacy notice
            </a>
            <a href="/terms" className="text-link hover:underline">
              Terms
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}

/** Screen chrome shared by the product previews below. Decorative: the text
 * around each preview says the same thing. */
function PreviewCard({ children }: { children: ReactNode }) {
  return (
    <div
      aria-hidden="true"
      className="flex flex-col gap-3 rounded-2xl border border-border bg-background p-4 shadow-sm"
    >
      {children}
    </div>
  );
}

/** The app's Ready to collect screen, in a phone frame, beside a print. */
function HeroVisual() {
  return (
    <div className="relative mx-auto flex w-full max-w-md justify-center lg:justify-end">
      <Image
        src={planter}
        alt="A printed planter"
        unoptimized
        priority
        className="absolute top-8 left-0 hidden aspect-square w-56 rounded-3xl object-cover shadow-lg sm:block"
      />
      <div
        aria-hidden="true"
        className="relative flex w-72 flex-col gap-4 rounded-4xl border-8 border-foreground bg-background p-5 shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <span className="font-mono text-muted text-xs">TK-1045</span>
          <StatusChip status="ready" />
        </div>
        <Image
          src={stand}
          alt=""
          unoptimized
          className="aspect-square w-full rounded-2xl object-cover"
        />
        <div className="flex flex-col gap-1">
          <span className="font-semibold">Phone stand</span>
          <span className="text-muted text-sm">PLA · Sage · ×1</span>
        </div>
        <div className="flex flex-col items-center gap-1 rounded-2xl bg-surface p-4">
          <span className="text-muted text-xs">Show this at pickup</span>
          <span className="font-mono font-semibold text-3xl tracking-widest tabular-nums">
            4821
          </span>
        </div>
        <span className="flex items-center gap-2 text-muted text-sm">
          <MapPin className="size-4" />
          Wei L. · Tampines · about 1 km
        </span>
      </div>
    </div>
  );
}

const PREVIEW_MAKERS = [
  { initial: "W", name: "Wei L.", area: "Tampines · about 1 km", picked: true },
  { initial: "A", name: "Aisha R.", area: "Bedok · about 3 km", picked: true },
  { initial: "D", name: "Daniel T.", area: "Pasir Ris · about 4 km" },
];

/** A small piece of the app screen behind each How it works step. */
function StepVisual({ step }: { step: number }) {
  if (step === 0) {
    return (
      <PreviewCard>
        <span className="font-semibold text-sm">Saved</span>
        {HERO_MODELS.slice(0, 3).map((m) => (
          <div key={m.label} className="flex items-center gap-3">
            <Image
              src={m.src}
              alt=""
              unoptimized
              className="size-10 rounded-lg object-cover"
            />
            <div className="flex min-w-0 flex-col">
              <span className="truncate font-medium text-sm">{m.label}</span>
              <span className="text-muted text-xs">From Printables</span>
            </div>
          </div>
        ))}
      </PreviewCard>
    );
  }
  if (step === 1) {
    return (
      <PreviewCard>
        <span className="font-semibold text-sm">Makers near you</span>
        {PREVIEW_MAKERS.map((m) => (
          <div key={m.name} className="flex items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface-secondary font-semibold text-sm">
              {m.initial}
            </span>
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="font-medium text-sm">{m.name}</span>
              <span className="text-muted text-xs">{m.area}</span>
            </div>
            {m.picked ? (
              <CircleCheck className="size-5 text-link" />
            ) : (
              <Circle className="size-5 text-muted" />
            )}
          </div>
        ))}
      </PreviewCard>
    );
  }
  return (
    <PreviewCard>
      <div className="flex items-center justify-between">
        <span className="font-semibold text-sm">Ready to collect</span>
        <StatusChip status="ready" />
      </div>
      <div className="flex flex-col items-center gap-1 rounded-xl bg-surface p-4">
        <span className="text-muted text-xs">Collection code</span>
        <span className="font-mono font-semibold text-3xl tracking-widest tabular-nums">
          4821
        </span>
      </div>
      <span className="flex items-center gap-2 text-muted text-xs">
        <MessageCircle className="size-4" />
        Wei L.: It's ready, see you after 6 pm!
      </span>
    </PreviewCard>
  );
}

/** What a request looks like on the Maker website. */
function MakerRequestPreview() {
  return (
    <PreviewCard>
      <div className="flex items-center justify-between">
        <span className="font-semibold text-sm">New request</span>
        <span className="text-muted text-xs">Expires in 22 h</span>
      </div>
      <div className="flex items-center gap-3">
        <Image
          src={planter}
          alt=""
          unoptimized
          className="size-12 rounded-xl object-cover"
        />
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="font-medium">Planter</span>
          <span className="text-muted text-sm">PLA · Sand · ×1</span>
          <span className="text-muted text-sm">Tampines · about 1 km</span>
        </div>
      </div>
      <div className="flex justify-end gap-2">
        <span className={buttonVariants({ variant: "outline", size: "sm" })}>
          Decline
        </span>
        <span className={buttonVariants({ size: "sm" })}>Accept</span>
      </div>
    </PreviewCard>
  );
}
