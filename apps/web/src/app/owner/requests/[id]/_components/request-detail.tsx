"use client";

import {
  Alert,
  Breadcrumbs,
  Button,
  buttonVariants,
  Card,
  Chip,
  Table,
  toast,
} from "@heroui/react";
import { AcceptRequestButton } from "@web/app/owner/_components/accept-request-button";
import {
  expiresIn,
  MATERIAL_NAME,
  plural,
  sentTo,
} from "@web/app/owner/_components/request-format";
import {
  declineRequestAction,
  undoDeclineRequestAction,
} from "@web/lib/actions";
import type { LineCheck, ReadyOnOption, Request } from "@web/lib/data/types";
import { formatDimensions, formatKm, formatMinutes } from "@web/lib/format";
import { Check, Clock, FileText, MapPin, Users } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

/** One request with all its models, before accepting: no name, no files. */
export function RequestDetail({
  request: r,
  readyOn,
  postalCode,
  ownerArea,
  now,
}: {
  request: Request;
  readyOn: ReadyOnOption[];
  postalCode: string;
  ownerArea: string;
  now: number;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const expiry = expiresIn(r.expiresAt, now);
  const notes = r.lines.filter((l) => l.note);

  const decline = () =>
    startTransition(async () => {
      const result = await declineRequestAction(r.id);
      if (result.ok) router.push(`/owner?declined=${encodeURIComponent(r.id)}`);
      else toast.danger(result.error);
    });

  const undo = () =>
    startTransition(async () => {
      const result = await undoDeclineRequestAction(r.id);
      if (!result.ok) toast.danger(result.error);
    });

  return (
    <>
      <Breadcrumbs className="mb-3">
        <Breadcrumbs.Item href="/owner">Requests</Breadcrumbs.Item>
        <Breadcrumbs.Item>Request from {r.customerArea}</Breadcrumbs.Item>
      </Breadcrumbs>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[26px] leading-[1.15] font-semibold tracking-[-0.025em] md:text-[30px]">
            <span className="tabular-nums">{plural(r.models, "model")}</span>,{" "}
            <span className="tabular-nums">{plural(r.pieces, "piece")}</span>
          </h1>
          <p className="mt-1 text-sm text-muted md:mt-1.5 md:text-[15px]">
            One request from one customer. Accepting takes all of it: one
            pickup, one chat.
          </p>
        </div>
        {r.state === "open" && (
          <Chip
            size="lg"
            variant="secondary"
            color={expiry.soon ? "warning" : "default"}
            className="tabular-nums"
          >
            <Clock aria-hidden="true" className="size-3.5" />
            <Chip.Label>{expiry.text}</Chip.Label>
          </Chip>
        )}
      </div>

      <div className="flex flex-wrap items-start gap-6">
        <Table className="min-w-0 flex-[999_1_560px]">
          <Table.ScrollContainer>
            <Table.Content
              aria-label="Models in this request"
              className="min-w-[760px]"
            >
              <Table.Header>
                <Table.Column isRowHeader>Model</Table.Column>
                <Table.Column>Material</Table.Column>
                <Table.Column className="text-right">Qty</Table.Column>
                <Table.Column>Size</Table.Column>
                <Table.Column className="text-right">Filament</Table.Column>
                <Table.Column className="text-right">Time</Table.Column>
                <Table.Column>Your printer</Table.Column>
              </Table.Header>
              <Table.Body>
                {r.lines.map((line) => (
                  <Table.Row key={line.id} id={line.id}>
                    <Table.Cell>
                      <span className="flex items-center gap-3">
                        <span
                          aria-hidden="true"
                          className="size-9 shrink-0 rounded-lg border border-border"
                          style={{ backgroundColor: line.colour.hex }}
                        />
                        <span className="font-medium">{line.name}</span>
                      </span>
                    </Table.Cell>
                    <Table.Cell className="whitespace-nowrap">
                      {MATERIAL_NAME[line.material]} · {line.colour.name}
                    </Table.Cell>
                    <Table.Cell className="text-right tabular-nums">
                      ×{line.quantity}
                    </Table.Cell>
                    <Table.Cell className="whitespace-nowrap text-default-soft-foreground tabular-nums">
                      {formatDimensions(line.sizeMm)}
                    </Table.Cell>
                    <Table.Cell className="text-right whitespace-nowrap tabular-nums">
                      {line.grams} g
                    </Table.Cell>
                    <Table.Cell className="text-right whitespace-nowrap tabular-nums">
                      {formatMinutes(line.minutes)}
                    </Table.Cell>
                    <Table.Cell className="whitespace-nowrap">
                      <CheckText check={line.check} />
                    </Table.Cell>
                  </Table.Row>
                ))}
                <Table.Row id="total" className="font-semibold">
                  <Table.Cell>Total</Table.Cell>
                  <Table.Cell>{""}</Table.Cell>
                  <Table.Cell className="text-right tabular-nums">
                    ×{r.pieces}
                  </Table.Cell>
                  <Table.Cell>{""}</Table.Cell>
                  <Table.Cell className="text-right whitespace-nowrap tabular-nums">
                    {r.grams} g
                  </Table.Cell>
                  <Table.Cell className="text-right whitespace-nowrap tabular-nums">
                    {formatMinutes(r.minutes)}
                  </Table.Cell>
                  <Table.Cell>{""}</Table.Cell>
                </Table.Row>
              </Table.Body>
            </Table.Content>
          </Table.ScrollContainer>
          {notes.length > 0 && (
            <Table.Footer className="flex flex-col gap-2">
              {notes.map((line) => (
                <p
                  key={line.id}
                  className="w-full rounded-[10px] bg-background px-3.5 py-3 text-sm text-default-soft-foreground"
                >
                  <span className="font-medium text-foreground">
                    Customer's note on the {line.name.toLowerCase()}:
                  </span>{" "}
                  {line.note}
                </p>
              ))}
            </Table.Footer>
          )}
        </Table>

        <aside className="flex min-w-0 flex-[1_1_320px] flex-col gap-4">
          <Card
            role="region"
            aria-label="Customer"
            className="gap-2.5 text-sm text-default-soft-foreground [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted"
          >
            <div className="flex items-center gap-2">
              <MapPin aria-hidden="true" />
              <span>
                Customer in {r.customerArea} ·{" "}
                <span className="tabular-nums">{formatKm(r.distanceKm)}</span>
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Users aria-hidden="true" />
              <span>{sentTo(r.otherOwners)}</span>
            </div>
            <div className="flex items-center gap-2">
              <FileText aria-hidden="true" />
              <span>
                Files: <span className="tabular-nums">{r.fileCount}</span>,
                ready after you accept
              </span>
            </div>
          </Card>

          <Card role="region" aria-label="Decide" className="gap-3">
            {r.state === "open" ? (
              <>
                <p className="text-sm text-default-soft-foreground">
                  You can't accept part of a request. If one model doesn't suit
                  you, decline and the customer's other owners can still take
                  it.
                </p>
                <AcceptRequestButton
                  request={r}
                  readyOn={readyOn}
                  postalCode={postalCode}
                  ownerArea={ownerArea}
                  now={now}
                  label={
                    r.models > 1 ? `Accept all ${r.models} models` : "Accept"
                  }
                  fullWidth
                />
                <Button
                  variant="outline"
                  fullWidth
                  isPending={isPending}
                  onPress={decline}
                >
                  Decline
                </Button>
              </>
            ) : (
              <>
                <Closed request={r} />
                {r.state === "declined" && (
                  <Button
                    variant="outline"
                    fullWidth
                    isPending={isPending}
                    onPress={undo}
                  >
                    Undo decline
                  </Button>
                )}
                <Link
                  href="/owner"
                  className={buttonVariants({
                    variant: "outline",
                    fullWidth: true,
                  })}
                >
                  Back to requests
                </Link>
              </>
            )}
          </Card>
        </aside>
      </div>
    </>
  );
}

function CheckText({ check }: { check: LineCheck }) {
  if (!check.fits)
    return <span className="text-danger">Too big for your printer</span>;
  if (!check.inStock)
    return <span className="text-warning">Not in your stock</span>;
  return (
    <span className="inline-flex items-center gap-1.5 text-success">
      <Check aria-hidden="true" className="size-3.5" />
      Fits, in stock
    </span>
  );
}

/** Why the request can no longer be accepted. */
function Closed({ request: r }: { request: Request }) {
  const [title, description] =
    r.state === "declined"
      ? [
          "You declined this request",
          "The customer can still get it from the other owners they asked.",
        ]
      : r.state === "expired"
        ? [
            "This request expired",
            "No one accepted it in 24 hours. The customer can choose again.",
          ]
        : r.clearedBy === "customer_cancelled"
          ? [
              "The customer cancelled this order",
              "It's no longer open. Nothing changes for you.",
            ]
          : [
              "Another owner accepted this first",
              "It's no longer open. Nothing changes for you.",
            ];
  return (
    <Alert status={r.state === "expired" ? "warning" : "default"}>
      <Alert.Indicator />
      <Alert.Content>
        <Alert.Title>{title}</Alert.Title>
        <Alert.Description>{description}</Alert.Description>
      </Alert.Content>
    </Alert>
  );
}
