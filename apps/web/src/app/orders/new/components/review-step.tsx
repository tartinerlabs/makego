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
import type {
  Colour,
  Material,
  ModelFile,
  TravelRange,
} from "@web/lib/data/types";
import { formatDimensions, formatMinutes, TRAVEL_LABEL } from "@web/lib/format";
import { Box, CircleCheck, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";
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
    <>
      <dt className="text-muted">{label}</dt>
      <dd
        className={`min-w-0 text-right ${mono ? "font-mono tabular-nums" : "break-words tabular-nums"}`}
      >
        {children}
      </dd>
    </>
  );
}

/** Step 2: choose where to collect, check the summary, submit. */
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
    <div className="grid items-start gap-6 lg:grid-cols-3">
      <div className="flex min-w-0 flex-col gap-6 lg:col-span-2">
        <Card className="min-w-0">
          <Card.Header>
            <Card.Title id="pickup-h" render={(p) => <h2 {...p} />}>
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
                  Makers nearby.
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
                <span id="travel-label" className="font-medium text-sm">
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
              <Alert status={few ? "warning" : "success"}>
                <Alert.Indicator>
                  {few ? <TriangleAlert /> : <CircleCheck />}
                </Alert.Indicator>
                <Alert.Content>
                  <Alert.Title>
                    <span className="tabular-nums">{owners}</span>{" "}
                    {owners === 1 ? "Maker" : "Makers"} nearby can print this
                  </Alert.Title>
                  <Alert.Description>
                    {few
                      ? "With only one Maker, it may take longer to be claimed. Travelling a bit further gives you more options."
                      : `They have ${material.name} in ${colour.name} in stock. Pickup is at the Maker's place, which you'll see once your print is ready.`}
                  </Alert.Description>
                </Alert.Content>
              </Alert>
            </div>
          </Card.Content>
        </Card>

        <Card className="min-w-0">
          <Card.Header>
            <Card.Title id="next-h" render={(p) => <h2 {...p} />}>
              What happens next
            </Card.Title>
          </Card.Header>
          <Card.Content className="gap-4">
            <ol className="flex list-decimal flex-col gap-2 ps-5 text-sm">
              <li>
                Your job goes on the board for Makers near{" "}
                <strong className="font-medium">{area}</strong>.
              </li>
              <li>A Maker claims it and tells you when it'll be ready.</li>
              <li>
                When it's printed, you get their address, a pickup window and a
                collection code.
              </li>
              <li>Collect it and show the code.</li>
            </ol>
            <p className="text-muted text-sm">
              You can change or cancel the order until a Maker claims it.
            </p>
          </Card.Content>
        </Card>
      </div>

      <aside aria-labelledby="print-h" className="lg:sticky lg:top-6">
        <Card className="min-w-0">
          <Card.Header className="flex-row items-center justify-between gap-3">
            <Card.Title id="print-h" render={(p) => <h2 {...p} />}>
              Order summary
            </Card.Title>
            <Link onPress={onBack} className="font-medium">
              Edit
            </Link>
          </Card.Header>
          <Card.Content className="gap-4">
            <div className="flex items-center gap-3">
              <div
                role="img"
                aria-label={`Preview of ${title}`}
                className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-surface-secondary"
              >
                <span style={{ color: colour.hex }}>
                  <Box />
                </span>
              </div>
              <p className="min-w-0 truncate font-medium">{title}</p>
            </div>
            <dl className="grid grid-cols-2 gap-y-2.5 text-sm">
              <Fact label="File">{file.name}</Fact>
              <Fact label="Size" mono>
                {formatDimensions(file.dimensionsMm)}
              </Fact>
              <Fact label="Material">{material.name}</Fact>
              <Fact label="Colour">
                <span className="inline-flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className="size-3 shrink-0 rounded-full border border-border"
                    style={{ backgroundColor: colour.hex }}
                  />
                  {colour.name}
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
            {notes.trim() && (
              <div className="rounded-xl bg-surface-secondary px-3.5 py-3 text-sm">
                <p className="text-muted">Notes for the Maker</p>
                <p className="whitespace-pre-line break-words">
                  {notes.trim()}
                </p>
              </div>
            )}
            <div aria-live="assertive">
              {error && (
                <Alert status="danger">
                  <Alert.Indicator />
                  <Alert.Content>
                    <Alert.Title>We couldn't submit your order</Alert.Title>
                    <Alert.Description>{error}</Alert.Description>
                  </Alert.Content>
                </Alert>
              )}
            </div>
          </Card.Content>
          <Card.Footer className="flex-col gap-2">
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
          </Card.Footer>
        </Card>
      </aside>
    </div>
  );
}
