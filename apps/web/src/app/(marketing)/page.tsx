import { Accordion, buttonVariants, Chip } from "@heroui/react";
import brand from "@repo/brand";
import {
  ArrowRight,
  Bell,
  ChevronDown,
  ChevronRight,
  CircleDollarSign,
  Eye,
  EyeOff,
  Hand,
  Lock,
  MapPin,
  MessageCircle,
  MonitorSmartphone,
  Package,
  Smartphone,
  Wallet,
} from "lucide-react";
import type { Metadata } from "next";
import { type CSSProperties, Fragment, type ReactNode } from "react";
import {
  CartLine,
  MakerList,
  ModelTile,
  ReadyCard,
  SavedPhone,
} from "./components/app-previews";
import { SiteHeader } from "./components/site-header";
import { Waitlist } from "./components/waitlist";

/** Links here scroll to the waitlist with the maker role picked (see Waitlist). */
const MAKER_ANCHOR = "become-maker";

export const metadata: Metadata = {
  title: { absolute: `${brand.name}: 3D prints from makers near you` },
  description:
    "Save a model from Printables, MakerWorld or Thingiverse, send it to up to three makers nearby, and collect the print with a 4-digit code. Join the waitlist.",
};

const WRAP = "mx-auto w-full max-w-[1200px] px-5 md:px-8";
const SECTION = "py-16 md:py-24";
const H2 =
  "text-[2rem] leading-[1.1] font-extrabold tracking-[-0.03em] text-balance md:text-[2.75rem]";
const LEAD = "text-[1.0625rem] leading-relaxed text-muted text-pretty";

/** One accented word or phrase per heading. */
function Accent({ children }: { children: ReactNode }) {
  return <span className="text-link">{children}</span>;
}

/** Dashed marker for copy that waits on an open decision. */
function Tbc() {
  return (
    <span className="rounded-md border border-dashed border-muted px-2 text-[13px] leading-relaxed font-semibold tracking-wider text-default-soft-foreground">
      TBC
    </span>
  );
}

const HERO_WORDS = ["Get", "3D", "models", "printed", "by", "someone"];

const STEPS = [
  {
    preview: <CartLine />,
    title: "Share a model to the app",
    body: "Found something on Printables, MakerWorld or Thingiverse? Tap your phone's Share button to save it. Add saved models to your cart and set the material, colour and quantity for each.",
  },
  {
    preview: <MakerList />,
    title: "Pick up to 3 makers nearby",
    body: "Makers are listed by distance. Your whole cart goes out as one request, and the first maker to accept takes it. If nobody accepts within 24 hours, the request expires and you can choose again.",
  },
  {
    preview: <ReadyCard />,
    title: "Collect with a 4-digit code",
    body: "Chat with your maker in the app, with text and photos. When your order is ready, pick it up and show your code. Self-collect only for now.",
  },
];

const STATUSES = [
  { label: "Requested", color: "default" },
  { label: "Accepted", color: "default" },
  { label: "Printing", color: "accent" },
  { label: "Ready to collect", color: "success" },
  { label: "Collected", color: "default" },
] as const;

const MAKER_POINTS: {
  icon: ReactNode;
  title: string;
  body: string;
  tbc?: boolean;
}[] = [
  {
    icon: <Wallet />,
    title: "[Earn from your printer]",
    body: `[How makers are paid: who sets the price, how and when payouts happen, and any ${brand.name} fee. Not decided yet.]`,
    tbc: true,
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

const FAQS: { q: string; a: string; tbc?: boolean }[] = [
  {
    q: "Do I need to know anything about 3D printing?",
    a: "No. Pick a model you like and choose a material, colour and quantity. Your maker does the printing, and you can message them with text and photos if you have a question.",
  },
  {
    q: "What if no maker accepts my request?",
    a: "A request expires after 24 hours if no maker accepts it. You can then send it again and choose up to 5 makers this time.",
  },
  {
    q: "How much will a print cost?",
    a: "Pricing isn't set yet. Your maker will always confirm the price before printing starts, and nothing is paid to join the waitlist.",
  },
  {
    q: "How do I get my print?",
    a: "You collect it from your maker. Once they accept, you'll see their postal code, and at handover they check your 4-digit collection code. Delivery isn't offered yet.",
  },
  {
    q: "What does Verified mean?",
    a: `Verified means ${brand.name} has seen that maker’s printer working. Makers whose printer can’t be checked yet can still take requests, and show Not verified. Before you pick one, the app tells you what that means. Verified isn’t a promise about print quality.`,
  },
  {
    q: "As a maker, do I need to verify my printer?",
    a: `No. You can take requests without it. If your printer is supported, connect it to get the Verified badge. ${brand.name} only reads your printer’s status and never sends it commands, and your printer password stays at home.`,
  },
  {
    q: "How do makers get paid?",
    a: "[Pricing, payouts and fees for makers. Not decided yet.]",
    tbc: true,
  },
  {
    q: "As a maker, who comes to collect, and what do they see?",
    a: "The customer whose order you accepted. Before you accept, they see only your area and rough distance. After you accept, they see your pickup postal code, never your street or unit number, and you see their first name. At handover, you check their 4-digit collection code.",
  },
  {
    q: "What if a print fails or isn't right?",
    a: "You can message your maker in the app with text and photos. [What happens after a failed or wrong print. Not decided yet.]",
    tbc: true,
  },
  {
    q: `Where will ${brand.name} be available?`,
    a: "It starts in Singapore and is built to open in more places. Join the waitlist and we'll email you when it opens in your area.",
  },
];

export default function MarketingPage() {
  return (
    <div
      data-theme="marketing"
      className="flex min-h-full flex-col bg-background font-[-apple-system,BlinkMacSystemFont,system-ui,sans-serif] text-base text-foreground"
    >
      <a
        href="#main"
        className={`${buttonVariants()} sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-4 focus:z-50`}
      >
        Skip to content
      </a>
      <SiteHeader />
      <main id="main" tabIndex={-1} className="outline-none">
        {/* Hero */}
        <section aria-labelledby="hero-h" className="pt-12 pb-16 md:pt-20">
          <div
            className={`${WRAP} grid items-center gap-12 lg:grid-cols-[1fr_minmax(0,520px)]`}
          >
            <div className="flex flex-col gap-6">
              <span className="mg-rise flex items-center gap-2 text-[15px] font-medium text-muted">
                <MapPin className="size-4" />
                Starting in Singapore
              </span>
              <h1
                id="hero-h"
                className="text-[2.75rem] leading-[1.02] font-extrabold tracking-[-0.035em] text-balance md:text-[4rem]"
              >
                {HERO_WORDS.map((word, i) => (
                  <Fragment key={word}>
                    <span
                      className="mg-word"
                      style={{ "--d": `${60 + i * 60}ms` } as CSSProperties}
                    >
                      {word}
                    </span>{" "}
                  </Fragment>
                ))}
                <span
                  className="mg-word"
                  style={{ "--d": "420ms" } as CSSProperties}
                >
                  <span
                    className="mg-underline text-link"
                    style={{ "--d": "800ms" } as CSSProperties}
                  >
                    near you
                  </span>
                </span>
              </h1>
              <p className={`${LEAD} mg-rise max-w-[34em] [--d:500ms]`}>
                Save a model from Printables, MakerWorld or Thingiverse to the
                app. Send it to up to three makers nearby. Collect the finished
                part with a 4-digit code. You don't need a printer, or to know
                how one works.
              </p>
              <div className="mg-rise flex flex-wrap items-center gap-x-6 gap-y-3 [--d:580ms]">
                <a href="#waitlist" className={buttonVariants({ size: "lg" })}>
                  Join the waitlist
                </a>
                <a
                  href={`#${MAKER_ANCHOR}`}
                  className="inline-flex items-center gap-1 font-semibold text-link underline-offset-4 hover:underline"
                >
                  Have a 3D printer? Become a maker
                  <ArrowRight aria-hidden="true" className="mg-arrow size-4" />
                </a>
              </div>
              <ul className="mg-rise flex flex-col gap-2 text-[15px] text-muted [--d:660ms]">
                <HeroPoint icon={<Smartphone />}>iOS and Android app</HeroPoint>
                <HeroPoint icon={<MonitorSmartphone />}>
                  Makers set up on the web
                </HeroPoint>
                <HeroPoint icon={<CircleDollarSign />}>
                  Nothing to pay now
                </HeroPoint>
              </ul>
            </div>
            <div
              role="img"
              aria-label={`The ${brand.name} app's Saved screen, showing models shared from Printables, with printed models around it.`}
              className="relative mx-auto h-[420px] w-full max-w-[520px] md:h-[600px]"
            >
              <ModelTile
                model="organiser"
                className="mg-settle mg-float mg-straighten absolute top-[6%] left-0 [--d:450ms] [--dur:5.2s] size-36 rotate-[-6deg] rounded-3xl shadow-[0_12px_32px_rgba(28,25,23,0.12)] md:size-44"
              />
              <ModelTile
                model="planter"
                className="mg-settle mg-float mg-straighten absolute top-[2%] right-0 [--d:520ms] [--dur:4.4s] size-32 rotate-[5deg] rounded-3xl shadow-[0_12px_32px_rgba(28,25,23,0.12)] md:size-40"
              />
              <ModelTile
                model="vase"
                className="mg-settle mg-float mg-straighten absolute bottom-[8%] left-[2%] [--d:600ms] [--dur:6s] size-32 rotate-[4deg] rounded-3xl shadow-[0_12px_32px_rgba(28,25,23,0.12)] md:size-40"
              />
              <ModelTile
                model="octopus"
                className="mg-settle mg-float mg-straighten absolute right-[2%] bottom-[4%] [--d:680ms] [--dur:4.8s] size-36 rotate-[-4deg] rounded-3xl shadow-[0_12px_32px_rgba(28,25,23,0.12)] md:size-44"
              />
              <div className="mg-sink absolute inset-0">
                <div className="mg-settle absolute top-1/2 left-1/2 origin-center [--d:200ms] -translate-x-1/2 -translate-y-1/2 scale-[0.78] rotate-[-2deg] md:scale-100">
                  <SavedPhone />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section
          id="how"
          aria-labelledby="how-h"
          className={`${SECTION} scroll-mt-24 border-t border-separator`}
        >
          <div className={`${WRAP} flex flex-col gap-12`}>
            <div className="mg-reveal-kids flex max-w-[44em] flex-col gap-4">
              <h2 id="how-h" className={H2}>
                From a link on your phone to a part{" "}
                <Accent>in your hand</Accent>
              </h2>
              <p className={LEAD}>
                The model comes from a designer on a site you already browse. A
                maker near you prints it. {brand.name} connects the two and owns
                no printers.
              </p>
            </div>
            <ol className="grid gap-6 lg:grid-cols-3">
              {STEPS.map((step, i) => (
                <li
                  key={step.title}
                  className="mg-reveal mg-lift flex flex-col gap-4 rounded-3xl bg-surface p-4 pb-6 shadow-[0_0_0_1px_var(--border)]"
                >
                  <div
                    aria-hidden="true"
                    className="mg-preview flex h-56 items-center justify-center rounded-2xl bg-default"
                  >
                    {step.preview}
                  </div>
                  <div className="flex flex-col gap-2 px-2">
                    <div className="flex items-center gap-3">
                      <span
                        aria-hidden="true"
                        className="mg-pop flex size-8 shrink-0 items-center justify-center rounded-full bg-foreground text-[15px] font-bold text-background"
                      >
                        {i + 1}
                      </span>
                      <h3 className="text-[1.1875rem] font-bold tracking-tight">
                        <span className="sr-only">Step {i + 1}: </span>
                        {step.title}
                      </h3>
                    </div>
                    <p className={LEAD}>{step.body}</p>
                  </div>
                </li>
              ))}
            </ol>
            <div className="mg-reveal flex flex-col gap-3">
              <h3 className="text-[1.0625rem] font-semibold">
                Every order shows where it is
              </h3>
              <ol
                aria-label="Order status, in order"
                className="flex flex-wrap items-center gap-2"
              >
                {STATUSES.map((s, i) => (
                  <li
                    key={s.label}
                    className="mg-pop flex items-center gap-2"
                    style={{ "--i": i } as CSSProperties}
                  >
                    <Chip className="mg-step" color={s.color} variant="soft">
                      {s.label}
                    </Chip>
                    {i < STATUSES.length - 1 ? (
                      <ChevronRight
                        aria-hidden="true"
                        className="mg-nudge size-4 text-muted"
                      />
                    ) : null}
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* Makers */}
        <section
          id="makers"
          aria-labelledby="makers-h"
          className={`${SECTION} scroll-mt-24 border-t border-separator bg-surface-secondary`}
        >
          <div className={`${WRAP} grid gap-12 lg:grid-cols-2`}>
            <div className="mg-reveal-kids flex flex-col gap-6">
              <h2 id="makers-h" className={H2}>
                Your printer, printing for people <Accent>down the road</Accent>
              </h2>
              <p className={LEAD}>
                Makers are people near you with a 3D printer. If you have one,
                you can print orders for people in your area, on your terms. Set
                up on the website, then switch on Accept new requests when
                you're ready.
              </p>
              <div
                aria-hidden="true"
                className="relative h-72 w-full max-w-[480px]"
              >
                <ModelTile
                  model="stand"
                  className="mg-parallax mg-straighten absolute top-[10%] left-[4%] [--px:18px] size-36 rotate-[-5deg] rounded-3xl shadow-[0_12px_32px_rgba(28,25,23,0.12)]"
                />
                <ModelTile
                  model="cup"
                  className="mg-parallax mg-straighten absolute top-0 left-[34%] [--px:32px] size-40 rotate-[2deg] rounded-3xl shadow-[0_12px_32px_rgba(28,25,23,0.12)]"
                />
                <ModelTile
                  model="shelf"
                  className="mg-parallax mg-straighten absolute top-[18%] right-[2%] [--px:12px] size-32 rotate-[6deg] rounded-3xl shadow-[0_12px_32px_rgba(28,25,23,0.12)]"
                />
                <ModelTile
                  model="headphones"
                  className="mg-parallax mg-straighten absolute bottom-0 left-[18%] [--px:26px] size-28 rotate-[-3deg] rounded-3xl shadow-[0_12px_32px_rgba(28,25,23,0.12)]"
                />
                <ModelTile
                  model="planter"
                  className="mg-parallax mg-straighten absolute right-[22%] bottom-[2%] [--px:-14px] size-28 rotate-[4deg] rounded-3xl shadow-[0_12px_32px_rgba(28,25,23,0.12)]"
                />
              </div>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                <a
                  href={`#${MAKER_ANCHOR}`}
                  className={buttonVariants({ size: "lg" })}
                >
                  Join as a maker
                </a>
                <span className="text-[15px] text-muted">
                  One account: makers can order prints too
                </span>
              </div>
            </div>
            <ul className="flex flex-col gap-8 lg:pt-4">
              {MAKER_POINTS.map((p) => (
                <li key={p.title} className="mg-slide flex items-start gap-4">
                  <span
                    aria-hidden="true"
                    className="mg-pop flex size-10 shrink-0 items-center justify-center rounded-xl bg-surface shadow-[0_0_0_1px_var(--border)] [&>svg]:size-5"
                  >
                    {p.icon}
                  </span>
                  <div className="flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <h3 className="text-[1.1875rem] font-bold tracking-tight">
                        {p.title}
                      </h3>
                      {p.tbc ? <Tbc /> : null}
                    </div>
                    <p className={LEAD}>{p.body}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Privacy */}
        <section
          id="privacy"
          aria-labelledby="privacy-h"
          className={`${SECTION} scroll-mt-24 border-t border-separator`}
        >
          <div className={`${WRAP} flex flex-col gap-10`}>
            <div className="mg-reveal-kids flex max-w-[44em] flex-col gap-4">
              <h2 id="privacy-h" className={H2}>
                No street addresses. <Accent>Ever.</Accent>
              </h2>
              <p className={LEAD}>
                Makers get your first name. You get their postal code once they
                accept. Each side sees what the job needs, when it needs it.
              </p>
            </div>
            <div className="mg-card mg-lift overflow-hidden rounded-3xl bg-surface shadow-[0_0_0_1px_var(--border)]">
              <table className="w-full border-collapse text-left">
                <caption className="sr-only">
                  What each person can see, before and after a maker accepts
                </caption>
                <thead className="max-md:sr-only">
                  <tr className="border-b border-separator text-[15px] text-muted">
                    <th scope="col" className="w-1/4 px-6 py-4 font-semibold">
                      Who sees what
                    </th>
                    <th scope="col" className="px-6 py-4 font-semibold">
                      <span className="flex items-center gap-2">
                        <EyeOff aria-hidden="true" className="mg-pop size-4" />
                        Before a maker accepts
                      </span>
                    </th>
                    <th scope="col" className="px-6 py-4 font-semibold">
                      <span className="flex items-center gap-2">
                        <Eye
                          aria-hidden="true"
                          className="mg-pop size-4"
                          style={{ "--i": 2 } as CSSProperties}
                        />
                        After a maker accepts
                      </span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <PrivacyRow
                    who="You see the maker's"
                    before="Area and rough distance, while you choose"
                    after={
                      <>
                        <strong className="mg-mark">Pickup postal code.</strong>{" "}
                        Never a street or unit number.
                      </>
                    }
                  />
                  <PrivacyRow
                    who="The maker sees your"
                    before="Area and rough distance"
                    after={<strong className="mg-mark">First name</strong>}
                    last
                  />
                </tbody>
              </table>
            </div>
            <ul className="mg-reveal grid gap-4 md:grid-cols-2">
              <li className="flex items-start gap-3">
                <Lock
                  aria-hidden="true"
                  className="mg-pop mt-1 size-5 shrink-0 text-muted"
                />
                <span className={LEAD}>
                  <strong className="text-foreground">Price.</strong> Your maker
                  confirms it before printing. Nothing is paid now.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <MessageCircle
                  aria-hidden="true"
                  className="mg-pop mt-1 size-5 shrink-0 text-muted"
                />
                <span className={LEAD}>
                  <strong className="text-foreground">Chat and photos.</strong>{" "}
                  Deleted 7 days after the handover is complete.
                </span>
              </li>
            </ul>
          </div>
        </section>

        {/* Waitlist */}
        <section
          id="waitlist"
          aria-labelledby="waitlist-h"
          className={`${SECTION} scroll-mt-24 border-t border-separator bg-surface-secondary`}
        >
          <span id={MAKER_ANCHOR} className="block scroll-mt-24" />
          <div
            className={`${WRAP} grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]`}
          >
            <div className="mg-reveal-kids flex flex-col gap-6">
              <h2 id="waitlist-h" className={H2}>
                Get in before it opens <Accent>near you</Accent>
              </h2>
              <p className={LEAD}>
                Tell us which side you're on and where to reach you. It opens in
                Singapore first.
              </p>
              <div className="flex flex-col gap-3">
                <h3 className="font-semibold">After you join</h3>
                <ol className="flex flex-col gap-3">
                  {[
                    `We email you when ${brand.name} opens near you.`,
                    "Customers get a link to the app for iOS or Android.",
                    "Makers get a link to the maker website to add a printer, filament and pickup postal code.",
                  ].map((text, i) => (
                    <li key={text} className="flex items-start gap-3">
                      <span
                        aria-hidden="true"
                        className="mg-pop flex size-7 shrink-0 items-center justify-center rounded-full bg-surface text-[13px] font-bold shadow-[0_0_0_1px_var(--border)]"
                      >
                        {i + 1}
                      </span>
                      <span className="pt-0.5 text-muted">{text}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
            <Waitlist />
          </div>
        </section>

        {/* FAQ */}
        <section
          id="faq"
          aria-labelledby="faq-h"
          className={`${SECTION} scroll-mt-24 border-t border-separator`}
        >
          <div className={`${WRAP} flex max-w-[880px] flex-col gap-8`}>
            <h2 id="faq-h" className={`${H2} mg-reveal`}>
              Questions, answered plainly
            </h2>
            <Accordion allowsMultipleExpanded>
              {FAQS.map((f) => (
                <Accordion.Item key={f.q} className="mg-reveal">
                  <Accordion.Heading>
                    <Accordion.Trigger className="min-h-16 text-[1.0625rem] font-semibold">
                      <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        {f.q}
                        {f.tbc ? <Tbc /> : null}
                      </span>
                      <Accordion.Indicator>
                        <ChevronDown />
                      </Accordion.Indicator>
                    </Accordion.Trigger>
                  </Accordion.Heading>
                  <Accordion.Panel>
                    <Accordion.Body className={`${LEAD} max-w-[40em]`}>
                      {f.a}
                    </Accordion.Body>
                  </Accordion.Panel>
                </Accordion.Item>
              ))}
            </Accordion>
          </div>
        </section>
      </main>

      <footer className="border-t border-separator">
        <div
          className={`${WRAP} mg-reveal-kids flex flex-wrap items-center justify-between gap-x-8 gap-y-4 py-8`}
        >
          <div className="flex flex-col gap-1">
            <span className="text-[1.1875rem] font-extrabold tracking-tight">
              {brand.name}
            </span>
            <span className="text-[15px] text-muted">
              3D printing by makers near you. Starting in Singapore.
            </span>
          </div>
          <nav aria-label="Legal" className="flex gap-6 text-[15px]">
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

function HeroPoint({
  icon,
  children,
}: {
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <li className="flex items-center gap-2 [&>svg]:size-4">
      {icon}
      {children}
    </li>
  );
}

function PrivacyRow({
  who,
  before,
  after,
  last = false,
}: {
  who: string;
  before: ReactNode;
  after: ReactNode;
  last?: boolean;
}) {
  return (
    <tr
      className={`mg-reveal max-md:block max-md:py-4 ${last ? "" : "border-b border-separator"}`}
    >
      <th
        scope="row"
        className="px-6 py-5 align-top font-semibold max-md:block max-md:py-2"
      >
        {who}
      </th>
      <td className="px-6 py-5 align-top text-muted max-md:block max-md:py-2">
        <span
          aria-hidden="true"
          className="mb-1 block text-[13px] font-semibold md:hidden"
        >
          Before a maker accepts
        </span>
        {before}
      </td>
      <td className="px-6 py-5 align-top max-md:block max-md:py-2">
        <span
          aria-hidden="true"
          className="mb-1 block text-[13px] font-semibold text-muted md:hidden"
        >
          After a maker accepts
        </span>
        {after}
      </td>
    </tr>
  );
}
