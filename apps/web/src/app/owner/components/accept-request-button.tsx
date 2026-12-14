"use client";

import {
  Alert,
  Button,
  Description,
  Label,
  Modal,
  useOverlayState,
} from "@heroui/react";
import { RadioButtonGroup } from "@heroui-pro/react";
import { ModelLink } from "@web/components/model-link";
import { acceptRequestAction } from "@web/lib/actions";
import type { ReadyOnOption, Request } from "@web/lib/data/types";
import { formatDay, formatKm, formatMinutes } from "@web/lib/format";
import { Link as LinkIcon, MapPin, RotateCcw, Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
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
  now,
  label,
  fullWidth,
}: {
  request: Request;
  readyOn: ReadyOnOption[];
  postalCode: string;
  ownerArea: string;
  now: number;
  label: string;
  fullWidth?: boolean;
}) {
  const router = useRouter();
  const modal = useOverlayState();
  const suggested = readyOn.find((d) => d.suggested) ?? readyOn[0];
  const [day, setDay] = useState(suggested?.isoDate ?? "");
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();
  const { models, pieces } = request;
  const linked = request.lines.some((l) => l.sourceUrl);
  // Totals only when every line has them; linked models have none.
  const known = request.lines.every(
    (l) => l.grams !== undefined && l.minutes !== undefined,
  );
  const acceptLabel =
    models > 1 ? `Accept all ${models} models` : "Accept order";

  const open = () => {
    setDay(suggested?.isoDate ?? "");
    setError(undefined);
    modal.open();
  };

  const accept = () => {
    setError(undefined);
    startTransition(async () => {
      const result = await acceptRequestAction(request.id, day);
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
        <Modal.Container size="md">
          <Modal.Dialog>
            <Modal.CloseTrigger />
            <Modal.Header>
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
                <span className="tabular-nums">
                  {formatKm(request.distanceKm)}
                </span>
              </p>
            </Modal.Header>
            <Modal.Body className="flex flex-col gap-5">
              <div>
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
                          <span className="tabular-nums">×{line.quantity}</span>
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
                          <span className="text-right text-[13px] whitespace-nowrap text-default-soft-foreground tabular-nums">
                            {line.grams} g · {formatMinutes(line.minutes)}
                          </span>
                        )
                      )}
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-sm text-default-soft-foreground">
                  Accepting takes the whole order. You print all{" "}
                  {plural(models, "model")}, hand over all{" "}
                  {plural(pieces, "piece")} in one pickup against one code, and
                  chat with the customer in one chat.
                </p>
              </div>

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
                  <RadioButtonGroup.Item key={d.isoDate} value={d.isoDate}>
                    <RadioButtonGroup.Indicator />
                    <RadioButtonGroup.ItemContent>
                      <Label>{d.suggested ? "Suggested" : d.label}</Label>
                      <Description className="tabular-nums">
                        {formatDay(d.isoDate)}
                      </Description>
                    </RadioButtonGroup.ItemContent>
                  </RadioButtonGroup.Item>
                ))}
                <Description className="col-span-full text-[13px] text-pretty">
                  {known && request.minutes !== undefined ? (
                    <>
                      About{" "}
                      <span className="tabular-nums">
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
                  The customer sees this date. You can update it later if
                  something comes up.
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
                  <Users aria-hidden="true" />
                  <span>
                    {request.otherOwners > 0
                      ? `Sent to you and ${plural(request.otherOwners, "other maker")}. The first to accept gets it.`
                      : "Sent to you only."}{" "}
                    <span className="tabular-nums">
                      {expiresIn(request.expiresAt, now).text}
                    </span>
                    .
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <MapPin aria-hidden="true" />
                  <span>
                    After you accept, the customer sees your postal code,{" "}
                    <span className="tabular-nums">{postalCode}</span> (
                    {ownerArea}), and you can chat. Never your street or unit.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <RotateCcw aria-hidden="true" />
                  <span>
                    If you can't finish it, you can release the whole order with
                    a reason. It all goes back to the customer to choose another
                    owner.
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
            <Modal.Footer>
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
