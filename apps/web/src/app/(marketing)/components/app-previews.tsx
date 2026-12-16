import { Chip } from "@heroui/react";
import { Check, List, Plus, ShoppingCart, Star } from "lucide-react";
import Image from "next/image";
import type { CSSProperties } from "react";
import cup from "../models/cup.webp";
import headphones from "../models/headphones.webp";
import label from "../models/label.webp";
import octopus from "../models/octopus.webp";
import organiser from "../models/organiser.webp";
import planter from "../models/planter.webp";
import shelf from "../models/shelf.webp";
import stand from "../models/stand.webp";
import vase from "../models/vase.webp";

const models = {
  organiser,
  shelf,
  label,
  headphones,
  planter,
  octopus,
  stand,
  vase,
  cup,
};
type Model = keyof typeof models;

export function ModelTile({
  model,
  className,
}: {
  model: Model;
  className: string;
}) {
  return <Image src={models[model]} alt="" unoptimized className={className} />;
}

const SAVED: {
  model: Model;
  name: string;
  isNew?: boolean;
  inCart?: boolean;
}[] = [
  { model: "organiser", name: "Modular cable organiser", isNew: true },
  { model: "shelf", name: "Hex wall shelf", inCart: true },
  { model: "label", name: "Desk drawer label holder" },
  { model: "headphones", name: "Over-ear headphone stand" },
];

/** The app's Saved tab inside a phone frame, for the hero. */
export function SavedPhone() {
  return (
    <div className="w-[260px] rounded-[44px] bg-foreground p-2.5 shadow-[0_24px_60px_rgba(28,25,23,0.22)]">
      <div className="flex h-[520px] flex-col overflow-hidden rounded-[36px] bg-background">
        <div className="mx-auto mt-2.5 h-6 w-24 rounded-full bg-foreground" />
        <div className="flex flex-1 flex-col gap-1 px-4 pt-4">
          <div className="flex items-center justify-between">
            <span className="text-xl font-extrabold tracking-tight">Saved</span>
            <span className="flex size-7 items-center justify-center rounded-full bg-default text-link">
              <Plus className="size-4" strokeWidth={2.5} />
            </span>
          </div>
          <span className="text-[11px] leading-tight text-muted">
            Models you shared from Printables, MakerWorld or Thingiverse.
          </span>
          <div className="mt-3 grid grid-cols-2 gap-3">
            {SAVED.map((m) => (
              <div key={m.name} className="flex flex-col gap-1">
                <div className="relative">
                  <ModelTile
                    model={m.model}
                    className="w-full aspect-square rounded-2xl"
                  />
                  {m.isNew ? (
                    <span className="mg-rise absolute top-2 left-2 rounded-full bg-foreground [--d:1200ms] px-2 text-[10px] font-semibold text-background">
                      New
                    </span>
                  ) : null}
                </div>
                <span className="text-[11px] leading-tight font-semibold">
                  {m.name}
                </span>
                {m.inCart ? (
                  <span className="flex items-center gap-1 text-[10px] text-muted">
                    <span className="size-1.5 rounded-full bg-success" />
                    In cart
                  </span>
                ) : null}
              </div>
            ))}
          </div>
        </div>
        <div className="mx-3 mb-3 flex justify-around rounded-full bg-surface py-2 shadow-[0_0_0_1px_var(--border)]">
          <TabItem icon={<Star className="size-4" />} label="Saved" current />
          <TabItem icon={<ShoppingCart className="size-4" />} label="Cart" />
          <TabItem icon={<List className="size-4" />} label="Orders" />
        </div>
      </div>
    </div>
  );
}

function TabItem({
  icon,
  label,
  current = false,
}: {
  icon: React.ReactNode;
  label: string;
  current?: boolean;
}) {
  return (
    <span
      className={`flex flex-col items-center gap-0.5 text-[10px] font-medium ${current ? "text-link" : "text-muted"}`}
    >
      {icon}
      {label}
    </span>
  );
}

/** A cart line, for step 1. */
export function CartLine() {
  return (
    <div className="flex w-[280px] rotate-[-1.5deg] items-center gap-3 rounded-2xl bg-surface p-2.5 shadow-[0_1px_2px_rgba(28,25,23,0.08),0_8px_24px_rgba(28,25,23,0.08)]">
      <ModelTile model="shelf" className="size-16 shrink-0 rounded-xl" />
      <div className="flex flex-col gap-1">
        <span className="text-[15px] font-semibold">Hex wall shelf</span>
        <span className="text-[13px] text-muted">From Printables</span>
        <span className="flex gap-1.5">
          <Chip size="sm" variant="soft">
            PLA
          </Chip>
          <Chip size="sm" variant="soft">
            Sand
          </Chip>
          <Chip size="sm" variant="soft">
            ×<Digit value={2} />
          </Chip>
        </span>
      </div>
    </div>
  );
}

const MAKERS = [
  {
    initials: "WL",
    name: "Wei Ling",
    meta: "Tampines, about 1 km",
    verified: false,
    picked: true,
  },
  {
    initials: "AR",
    name: "Arjun",
    meta: "Bedok, about 3 km",
    verified: true,
    picked: true,
  },
  {
    initials: "MT",
    name: "Marcus",
    meta: "Simei, about 3 km",
    verified: false,
    picked: false,
  },
];

/** Choose makers, for step 2. */
export function MakerList() {
  return (
    <div className="w-[280px] rotate-[1.5deg] rounded-2xl bg-surface px-3 py-1 shadow-[0_1px_2px_rgba(28,25,23,0.08),0_8px_24px_rgba(28,25,23,0.08)]">
      {MAKERS.map((m, i) => (
        <div
          key={m.name}
          className={`flex items-center gap-3 py-2 ${i < MAKERS.length - 1 ? "border-b border-separator" : ""}`}
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-border text-[13px] font-semibold text-default-soft-foreground">
            {m.initials}
          </span>
          <span className="flex grow flex-col">
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="text-[15px] font-semibold">{m.name}</span>
              {/* On hold until printer verification returns.
              <Chip
                size="sm"
                variant={m.verified ? "primary" : "secondary"}
                color={m.verified ? "accent" : "default"}
              >
                {m.verified ? "Verified" : "Not verified"}
              </Chip>
              */}
            </span>
            <span className="text-[13px] text-muted">{m.meta}</span>
          </span>
          {m.picked ? (
            <span
              className="mg-pop flex size-6 shrink-0 items-center justify-center rounded-full bg-foreground text-background"
              style={{ "--i": i * 2 } as CSSProperties}
            >
              <Check className="mg-draw size-3.5" strokeWidth={3} />
            </span>
          ) : (
            <span className="size-6 shrink-0 rounded-full border-2 border-muted" />
          )}
        </div>
      ))}
    </div>
  );
}

/** Ready to collect with the pickup code, for step 3. */
export function ReadyCard() {
  return (
    <div className="flex w-[260px] rotate-[-1deg] flex-col gap-2 rounded-2xl bg-success-soft p-4 shadow-[0_1px_2px_rgba(28,25,23,0.08),0_8px_24px_rgba(28,25,23,0.08)]">
      <span className="flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-[13px] font-semibold text-success">
          <span className="mg-ping size-1.5 rounded-full bg-success" />
          Ready to collect
        </span>
        <span className="font-mono text-[13px] font-semibold text-success">
          TK-1038
        </span>
      </span>
      <span className="text-[15px] leading-snug font-bold">
        Your prints are waiting with Wei Ling
      </span>
      <div className="flex items-center justify-between rounded-xl bg-surface px-3 py-2.5">
        <span className="text-[13px] leading-tight text-muted">
          Show this
          <br />
          pickup code
        </span>
        <span className="font-mono text-2xl font-semibold tabular-nums">
          <Digit value={4} />
          <Digit value={8} index={1} />
          <Digit value={1} index={2} />
          <Digit value={7} index={3} />
        </span>
      </div>
    </div>
  );
}

/** One odometer digit, 0–9 stacked; it rolls up to value as it scrolls into view. */
function Digit({ value, index = 0 }: { value: number; index?: number }) {
  return (
    <span
      className="mg-digit"
      style={{ "--v": value, "--i": index } as CSSProperties}
    >
      <span>
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => (
          <span key={d}>{d}</span>
        ))}
      </span>
    </span>
  );
}
