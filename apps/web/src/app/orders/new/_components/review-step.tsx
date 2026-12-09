"use client";

import {
  Alert,
  Button,
  Card,
  Description,
  Label,
  Link,
  ListBox,
  Select,
} from "@heroui/react";
import { Segment } from "@heroui-pro/react";
import type { ReactNode } from "react";
import type {
  Colour,
  Material,
  ModelFile,
  TravelRange,
} from "@/lib/data/types";
import { formatDimensions, formatMinutes, TRAVEL_LABEL } from "@/lib/format";
import { CheckCircleIcon, CubeIcon, WarningIcon } from "./icons";
import { GRAMS_EACH, MINUTES_EACH } from "./model";

const RANGES: TravelRange[] = ["area", "km5", "km10"];

type Props = {
  file: ModelFile;
  title: string;
  material: Material;
  colour: Colour;
  quantity: number;
  notes: string;
  areas: string[];
  area: string;
  onAreaChange: (area: string) => void;
  travel: TravelRange;
  onTravelChange: (travel: TravelRange) => void;
  ownersInRange: Record<TravelRange, number>;
  error: string | null;
  isSubmitting: boolean;
  onSubmit: () => void;
  onBack: () => void;
};

function Fact({
  label,
  children,
  mono,
}: {
  label: string;
  children: ReactNode;
  mono?: boolean;
}) {
  return (
    <div className="rounded-lg bg-background p-3">
      <dt className="text-[13px] text-muted">{label}</dt>
      <dd
        className={`min-w-0 font-medium ${mono ? "font-mono tabular-nums" : "break-words tabular-nums"}`}
      >
        {children}
      </dd>
    </div>
  );
}

function NextStep({ n, children }: { n: number; children: ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-default text-[13px] tabular-nums">
        {n}
      </span>
      <span>{children}</span>
    </li>
  );
}

/** Step 2: check the print, choose where to collect, submit. */
export function ReviewStep({
  file,
  title,
  material,
  colour,
  quantity,
  notes,
  areas,
  area,
  onAreaChange,
  travel,
  onTravelChange,
  ownersInRange,
  error,
  isSubmitting,
  onSubmit,
  onBack,
}: Props) {
  const owners = ownersInRange[travel];
  const few = owners < 2;

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,400px)]">
      <div className="flex min-w-0 flex-col gap-6">
        <Card className="min-w-0 border border-border md:p-6">
          <Card.Header className="flex-row items-center justify-between gap-3">
            <Card.Title
              id="print-h"
              className="text-[17px] leading-6 font-semibold"
              render={(p) => <h2 {...p} />}
            >
              Your print
            </Card.Title>
            <Link onPress={onBack} className="font-medium">
              Edit
            </Link>
          </Card.Header>
          <Card.Content className="gap-4">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
              <div
                role="img"
                aria-label={`Preview of ${title}`}
                className="flex size-40 shrink-0 items-center justify-center rounded-xl bg-default text-muted"
              >
                <span style={{ color: colour.hex }}>
                  <CubeIcon size={72} strokeWidth={1} />
                </span>
              </div>
              <dl className="grid grow grid-cols-1 gap-3 sm:grid-cols-2">
                <Fact label="File">{file.name}</Fact>
                <Fact label="Size" mono>
                  {formatDimensions(file.dimensionsMm)}
                </Fact>
                <Fact label="Material and colour">
                  <span className="flex items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className="size-3 shrink-0 rounded-full border border-border"
                      style={{ backgroundColor: colour.hex }}
                    />
                    {material.name} · {colour.name}
                  </span>
                </Fact>
                <Fact label="Quantity">{quantity}</Fact>
                <Fact label="Filament, estimated">
                  ≈ {GRAMS_EACH * quantity} g
                </Fact>
                <Fact label="Print time, estimated">
                  ≈ {formatMinutes(MINUTES_EACH * quantity)}
                </Fact>
              </dl>
            </div>
            {notes.trim() && (
              <div className="rounded-lg border border-border px-3.5 py-3 text-sm">
                <div className="text-[13px] text-muted">
                  Notes for the owner
                </div>
                <p className="break-words whitespace-pre-line">
                  {notes.trim()}
                </p>
              </div>
            )}
          </Card.Content>
        </Card>

        <Card className="min-w-0 border border-border md:p-6">
          <Card.Header>
            <Card.Title
              id="pickup-h"
              className="text-[17px] leading-6 font-semibold"
              render={(p) => <h2 {...p} />}
            >
              Pickup
            </Card.Title>
          </Card.Header>
          <Card.Content className="gap-4">
            <div className="grid gap-4 md:grid-cols-2">
              <Select
                value={area}
                onChange={(key) => {
                  if (typeof key === "string") onAreaChange(key);
                }}
                fullWidth
                isRequired
              >
                <Label>Collect near</Label>
                <Select.Trigger>
                  <Select.Value />
                  <Select.Indicator />
                </Select.Trigger>
                <Description>
                  Your area, not your address. We use it to match you with
                  owners nearby.
                </Description>
                <Select.Popover>
                  <ListBox>
                    {areas.map((a) => (
                      <ListBox.Item key={a} id={a} textValue={a}>
                        {a}
                        <ListBox.ItemIndicator />
                      </ListBox.Item>
                    ))}
                  </ListBox>
                </Select.Popover>
              </Select>
              <div className="flex min-w-0 flex-col gap-1.5">
                <span id="travel-label" className="text-sm font-medium">
                  How far will you travel?
                </span>
                <Segment
                  aria-labelledby="travel-label"
                  selectedKey={travel}
                  onSelectionChange={(key) =>
                    onTravelChange(key as TravelRange)
                  }
                  size="sm"
                  className="w-full"
                >
                  {RANGES.map((r) => (
                    <Segment.Item key={r} id={r} className="min-w-0 flex-1">
                      {TRAVEL_LABEL[r]}
                    </Segment.Item>
                  ))}
                </Segment>
              </div>
            </div>
            <div aria-live="polite">
              <Alert
                status={few ? "warning" : "success"}
                className="border border-border"
              >
                <Alert.Indicator>
                  {few ? <WarningIcon /> : <CheckCircleIcon />}
                </Alert.Indicator>
                <Alert.Content>
                  <Alert.Title>
                    <span className="tabular-nums">{owners}</span>{" "}
                    {owners === 1 ? "owner" : "owners"} nearby can print this
                  </Alert.Title>
                  <Alert.Description>
                    {few
                      ? "With only one owner, it may take longer to be claimed. Travelling a bit further gives you more options."
                      : `They have ${material.name} in ${colour.name} in stock. Pickup is at the owner's place, which you'll see once your print is ready.`}
                  </Alert.Description>
                </Alert.Content>
              </Alert>
            </div>
          </Card.Content>
        </Card>
      </div>

      <aside aria-labelledby="next-h">
        <Card className="min-w-0 border border-border md:p-6">
          <Card.Header>
            <Card.Title
              id="next-h"
              className="text-[17px] leading-6 font-semibold"
              render={(p) => <h2 {...p} />}
            >
              What happens next
            </Card.Title>
          </Card.Header>
          <Card.Content className="gap-4">
            <ol className="flex flex-col gap-3.5 text-sm">
              <NextStep n={1}>
                Your job goes on the board for owners near{" "}
                <strong className="font-medium">{area}</strong>.
              </NextStep>
              <NextStep n={2}>
                An owner claims it and tells you when it'll be ready.
              </NextStep>
              <NextStep n={3}>
                When it's printed, you get their address, a pickup window and a
                collection code.
              </NextStep>
              <NextStep n={4}>Collect it and show the code.</NextStep>
            </ol>
            <p className="rounded-lg bg-background px-3.5 py-3 text-[13px] text-default-soft-foreground">
              You can change or cancel the order until an owner claims it.
            </p>
            <div aria-live="assertive">
              {error && (
                <Alert status="danger" className="border border-border">
                  <Alert.Indicator />
                  <Alert.Content>
                    <Alert.Title>We couldn't submit your order</Alert.Title>
                    <Alert.Description>{error}</Alert.Description>
                  </Alert.Content>
                </Alert>
              )}
            </div>
            <Button fullWidth isPending={isSubmitting} onPress={onSubmit}>
              {isSubmitting ? "Submitting…" : "Submit order"}
            </Button>
            <Button
              fullWidth
              variant="outline"
              onPress={onBack}
              isDisabled={isSubmitting}
            >
              Back to edit
            </Button>
          </Card.Content>
        </Card>
      </aside>
    </div>
  );
}
