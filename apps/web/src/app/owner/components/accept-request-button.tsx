"use client";

import {
  Alert,
  Button,
  Description,
  FieldError,
  Label,
  Link,
  Modal,
  NumberField,
  TextArea,
  TextField,
  useOverlayState,
} from "@heroui/react";
import { RadioButtonGroup } from "@heroui-pro/react";
import { ModelLink } from "@web/components/model-link";
import { acceptRequestAction } from "@web/lib/actions";
import type {
  MakerPrices,
  MaterialId,
  ReadyOnOption,
  Request,
} from "@web/lib/data/types";
import { formatDay, formatKm, formatMinutes, formatSgd } from "@web/lib/format";
import { Link as LinkIcon, MapPin, Users, Wallet } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { expiresIn, MATERIAL_NAME, plural, weekday } from "./request-format";

/** Outcomes the page shows by itself once it refreshes (the request turns into a cleared card). */
const CLEARED = new Set(["taken", "cancelled", "expired"]);

/**
 * The Accept button and its confirm dialog. Accepting takes the whole order;
 * on success the Requests inbox shows the "Accepted and cleared" summary.
 */
export function AcceptRequestButton({
  request,
  readyOn,
  postalCode,
  ownerArea,
  prices,
  now,
  label,
  fullWidth,
}: {
  request: Request;
  readyOn: ReadyOnOption[];
  postalCode: string;
  ownerArea: string;
  /** The maker's saved rates, a guide for the total. Unset until setup's prices step. */
  prices?: MakerPrices;
  now: number;
  label: string;
  fullWidth?: boolean;
}) {
  const router = useRouter();
  const modal = useOverlayState();
  const suggested = readyOn.find((d) => d.suggested) ?? readyOn[0];
  const [day, setDay] = useState(suggested?.isoDate ?? "");
  const [total, setTotal] = useState<number>();
  const [totalError, setTotalError] = useState<string>();
  const totalPrefixId = useId();
  const [note, setNote] = useState("");
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();
  const { models, pieces } = request;
  const linked = request.lines.some((l) => l.sourceUrl);
  // Totals only when every line has them; linked models have none.
  const known = request.lines.every(
    (l) => l.grams !== undefined && l.minutes !== undefined,
  );
  const totalCents =
    total !== undefined && !Number.isNaN(total) && total >= 0.01
      ? Math.round(total * 100)
      : undefined;
  const acceptLabel =
    totalCents !== undefined
      ? `Accept for ${formatSgd(totalCents)}`
      : models > 1
        ? `Accept all ${models} models`
        : "Accept order";
  // This order's facts, to check against the rates
  const gramsBy = new Map<MaterialId, number>();
  for (const l of request.lines) {
    if (l.grams !== undefined)
      gramsBy.set(l.material, (gramsBy.get(l.material) ?? 0) + l.grams);
  }
  const longest = request.lines.every((l) => l.minutesEach !== undefined)
    ? Math.max(...request.lines.map((l) => l.minutesEach ?? 0))
    : undefined;
  const facts = [
    ...(known
      ? [...gramsBy].map(([m, g]) => `${MATERIAL_NAME[m]} ${g} g`)
      : []),
    known && request.minutes !== undefined
      ? `${formatMinutes(request.minutes)} in all`
      : undefined,
    longest !== undefined
      ? `longest print ${formatMinutes(longest)}`
      : undefined,
  ].filter(Boolean);

  const open = () => {
    setDay(suggested?.isoDate ?? "");
    setTotal(undefined);
    setTotalError(undefined);
    setNote("");
    setError(undefined);
    modal.open();
  };

  const accept = () => {
    // The field commits on blur or Enter, so check here rather than disabling Accept while typing
    if (totalCents === undefined) {
      setTotalError("Enter your total for this order.");
      return;
    }
    setTotalError(undefined);
    setError(undefined);
    startTransition(async () => {
      const result = await acceptRequestAction(request.id, day, {
        totalCents,
        note: note.trim() || undefined,
      });
      if (result.ok) {
        modal.close();
        router.push(`/owner?accepted=${encodeURIComponent(request.id)}`);
      } else if (CLEARED.has(result.code)) {
        // The refreshed page now shows why it's gone
        modal.close();
      } else if (result.code === "already_yours") {
        modal.close();
        router.push(`/owner/jobs/${encodeURIComponent(request.id)}`);
      } else {
        setError(result.error);
      }
    });
  };

  return (
    <>
      <Button
        fullWidth={fullWidth}
        aria-label={`Accept ${request.title}`}
        onPress={open}
      >
        {label}
      </Button>
      <Modal.Backdrop
        isOpen={modal.isOpen}
        onOpenChange={(isOpen) => {
          if (!isPending) modal.setOpen(isOpen);
        }}
      >
        <Modal.Container size="md" scroll="inside">
          <Modal.Dialog>
            <Modal.CloseTrigger />
            <Modal.Header className="border-b border-separator pb-4">
              <Modal.Heading>
                Accept order <span className="font-mono">{request.id}</span>?
              </Modal.Heading>
              <p className="text-sm text-muted">
                <span className="tabular-nums">
                  {plural(models, "model")} · {plural(pieces, "piece")}
                  {known &&
                    request.grams !== undefined &&
                    request.minutes !== undefined &&
                    ` · ${request.grams} g · ${formatMinutes(request.minutes)}`}
                </span>{" "}
                · Customer in {request.customerArea} ·{" "}
                <span className="font-mono tabular-nums">
                  {formatKm(request.distanceKm)}
                </span>
              </p>
            </Modal.Header>
            <Modal.Body className="flex flex-col gap-5">
              <ul
                aria-label="Models in this order"
                className="border-t border-separator"
              >
                {request.lines.map((line) => (
                  <li
                    key={line.id}
                    className="flex items-center gap-3 border-b border-separator py-2.5 text-sm"
                  >
                    <span
                      aria-hidden="true"
                      className="size-7 shrink-0 rounded-lg border border-border"
                      style={{ backgroundColor: line.colour.hex }}
                    />
                    <span className="min-w-0 grow">
                      <span className="block font-medium">{line.name}</span>
                      <span className="block text-[13px] text-muted">
                        {MATERIAL_NAME[line.material]} · {line.colour.name} ·{" "}
                        <span className="font-mono tabular-nums">
                          ×{line.quantity}
                        </span>
                      </span>
                    </span>
                    {line.sourceUrl ? (
                      <ModelLink
                        url={line.sourceUrl}
                        className="text-[13px] whitespace-nowrap"
                      />
                    ) : (
                      line.grams !== undefined &&
                      line.minutes !== undefined && (
                        <span className="text-right text-[13px] whitespace-nowrap text-default-soft-foreground font-mono tabular-nums">
                          {line.grams} g · {formatMinutes(line.minutes)}
                        </span>
                      )
                    )}
                  </li>
                ))}
              </ul>

              <NumberField
                value={total ?? Number.NaN}
                onChange={(v) => {
                  setTotal(v);
                  setTotalError(undefined);
                }}
                minValue={0.01}
                maxValue={10000}
                isInvalid={Boolean(totalError)}
                aria-describedby={totalPrefixId}
                formatOptions={{
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                }}
                isRequired
                isDisabled={isPending}
                className="grid gap-x-4 gap-y-1 sm:grid-cols-[minmax(0,1fr)_200px]"
              >
                <Label className="text-[15px] font-medium sm:col-start-1 sm:row-start-1">
                  Your total for this order
                </Label>
                <NumberField.Group className="h-[52px] grid-cols-[auto_1fr] sm:col-start-2 sm:row-span-2 sm:row-start-1 sm:self-end">
                  <span
                    id={totalPrefixId}
                    className="pl-3.5 text-default-soft-foreground"
                  >
                    S$
                  </span>
                  <NumberField.Input className="text-right font-mono text-[22px] font-medium tabular-nums" />
                </NumberField.Group>
                <Description className="sm:col-start-1 sm:row-start-2">
                  One price for everything. The customer pays it before you
                  start printing.
                </Description>
                <FieldError className="sm:col-span-2">{totalError}</FieldError>
              </NumberField>

              <div className="flex flex-col gap-2 rounded-xl border border-separator bg-background px-3.5 py-3 text-sm">
                {prices ? (
                  <>
                    <div className="flex items-baseline justify-between gap-3">
                      <h3 className="text-xs font-semibold tracking-[0.04em] text-muted uppercase">
                        Your rates
                      </h3>
                      <Link
                        href="/owner/onboarding?step=prices"
                        className="font-semibold no-underline"
                      >
                        Edit rates
                      </Link>
                    </div>
                    <dl className="grid gap-x-5 gap-y-1 text-[13px] sm:grid-cols-2">
                      {rateRows(prices).map(([k, v]) => (
                        <div
                          key={k}
                          className="flex justify-between gap-2 border-b border-separator py-[3px]"
                        >
                          <dt className="text-muted">{k}</dt>
                          <dd className="text-right font-mono tabular-nums">
                            {v}
                          </dd>
                        </div>
                      ))}
                    </dl>
                    {facts.length > 0 && (
                      <p className="text-[13px] text-default-soft-foreground tabular-nums">
                        This order: {facts.join(" · ")}.
                      </p>
                    )}
                  </>
                ) : (
                  <p className="text-default-soft-foreground">
                    You haven't set your rates yet.{" "}
                    <Link href="/owner/onboarding?step=prices">Edit rates</Link>
                  </p>
                )}
              </div>

              <TextField value={note} onChange={setNote} isDisabled={isPending}>
                <Label className="text-[15px] font-medium">
                  Note for the customer{" "}
                  <span className="font-normal text-muted">(optional)</span>
                </Label>
                <TextArea rows={2} maxLength={300} />
                <Description>
                  Say what's in the price, like design changes or finishing.
                </Description>
              </TextField>

              <RadioButtonGroup
                value={day}
                onChange={setDay}
                name="ready-on"
                variant="secondary"
                layout="grid"
                className="grid-cols-1 sm:grid-cols-3"
                isDisabled={isPending}
              >
                <Label className="col-span-full">When will it be ready?</Label>
                {readyOn.map((d) => (
                  <RadioButtonGroup.Item
                    key={d.isoDate}
                    value={d.isoDate}
                    className="rounded-[10px]! border-field-border! px-3! py-2.5! data-[selected=true]:border-transparent! data-[selected=true]:bg-[#ffedd5]! data-[selected=true]:ring-link!"
                  >
                    <RadioButtonGroup.Indicator />
                    <RadioButtonGroup.ItemContent>
                      <Label>{d.suggested ? "Suggested" : d.label}</Label>
                      <Description className="font-mono tabular-nums">
                        {formatDay(d.isoDate)}
                      </Description>
                    </RadioButtonGroup.ItemContent>
                  </RadioButtonGroup.Item>
                ))}
                <Description className="col-span-full text-[13px] text-pretty">
                  {known && request.minutes !== undefined ? (
                    <>
                      About{" "}
                      <span className="font-mono tabular-nums">
                        {formatMinutes(request.minutes)}
                      </span>{" "}
                      of printing
                      {suggested
                        ? `, so we suggest ${weekday(suggested.isoDate)}`
                        : ""}
                      .
                    </>
                  ) : (
                    "Pick the day you can have it ready."
                  )}{" "}
                  The customer sees this date.
                </Description>
              </RadioButtonGroup>

              <ul className="flex flex-col gap-2.5 rounded-[10px] bg-background px-3.5 py-3 text-sm text-default-soft-foreground [&_svg]:mt-0.5 [&_svg]:size-4 [&_svg]:shrink-0">
                {linked && (
                  <li className="flex items-start gap-2.5">
                    <LinkIcon aria-hidden="true" />
                    <span>
                      Linked models come with no size or estimates. Open each
                      link and check it fits your printer before you accept.
                    </span>
                  </li>
                )}
                <li className="flex items-start gap-2.5">
                  <Wallet aria-hidden="true" />
                  <span>
                    The customer sees your total and your note, then pays or
                    chooses another maker. You start printing once they've paid.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Users aria-hidden="true" />
                  <span>
                    {request.otherOwners > 0
                      ? `Sent to you and ${plural(request.otherOwners, "other maker")}. The first to accept gets it.`
                      : "Sent to you only."}{" "}
                    <span className="font-mono tabular-nums">
                      {expiresIn(request.expiresAt, now).text}
                    </span>
                    .
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <MapPin aria-hidden="true" />
                  <span>
                    After you accept, the customer sees your postal code,{" "}
                    <span className="font-mono tabular-nums">{postalCode}</span>{" "}
                    ({ownerArea}), and you can chat. Never your street or unit.
                  </span>
                </li>
              </ul>

              <div aria-live="polite" className="empty:-mt-5">
                {error && (
                  <Alert status="danger">
                    <Alert.Indicator />
                    <Alert.Content>
                      <Alert.Title>Couldn't accept this order</Alert.Title>
                      <Alert.Description>{error}</Alert.Description>
                    </Alert.Content>
                  </Alert>
                )}
              </div>
            </Modal.Body>
            <Modal.Footer className="border-t border-separator pt-4">
              <Button slot="close" variant="outline" isDisabled={isPending}>
                Cancel
              </Button>
              <Button isPending={isPending} isDisabled={!day} onPress={accept}>
                {acceptLabel}
              </Button>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </>
  );
}

/** The maker's saved rates as label and value rows. */
function rateRows(p: MakerPrices) {
  return [
    ["Minimum order", formatSgd(p.minOrderCents)],
    ["Setup fee", formatSgd(p.setupFeeCents)],
    ...(Object.entries(p.perGramCents) as [MaterialId, number][]).map(
      ([m, c]) => [MATERIAL_NAME[m], `${formatSgd(c)} / g`],
    ),
    ["Over 10 h", `${formatSgd(p.longPrintPerHourCents)} / h`],
    ["Multi-colour", `${formatSgd(p.multiColourPerModelCents)} / model`],
    ["Urgent", `${p.urgentPercent}% extra`],
    ...(p.bulk
      ? [["Bulk", `${p.bulk.pieces} for ${formatSgd(p.bulk.totalCents)}`]]
      : []),
  ];
}
