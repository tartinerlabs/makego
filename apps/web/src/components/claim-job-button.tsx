"use client";

import { Alert, Button, Description, Label, Modal, toast } from "@heroui/react";
import { RadioButtonGroup } from "@heroui-pro/react";
import { useRouter } from "next/navigation";
import {
  type ReactNode,
  useEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import { claimJobAction } from "@/lib/actions";
import { formatDay } from "@/lib/format";

const DAY_MS = 24 * 60 * 60 * 1000;

type ReadyChoice = { id: string; label: string; isoDate: string };

/** Today, tomorrow and in 2 days as YYYY-MM-DD in Singapore time. */
function readyChoices(): ReadyChoice[] {
  const iso = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Singapore",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const now = Date.now();
  return [
    { id: "today", label: "Today", offset: 0 },
    { id: "tomorrow", label: "Tomorrow", offset: 1 },
    { id: "later", label: "In 2 days", offset: 2 },
  ].map(({ id, label, offset }) => ({
    id,
    label,
    isoDate: iso.format(new Date(now + offset * DAY_MS)),
  }));
}

/**
 * The "Claim job" button and its dialog. Used on the job board and the job
 * detail page. `summary`, `customerName` and `area` are optional extras that
 * fill in the dialog and toast when the caller has them.
 */
export function ClaimJobButton({
  jobId,
  title,
  fullWidth,
  summary,
  customerName,
  area,
}: {
  jobId: string;
  title: string;
  fullWidth?: boolean;
  summary?: ReactNode;
  customerName?: string;
  area?: string;
}) {
  const router = useRouter();
  const [isOpen, setOpen] = useState(false);
  const [choices, setChoices] = useState<ReadyChoice[]>([]);
  const [readyOn, setReadyOn] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [inline, setInline] = useState<"taken" | "cancelled" | null>(null);
  const [isPending, startTransition] = useTransition();
  const dismissRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef(false);

  // The trigger and dialog unmount when the inline state shows, so move focus
  // to Dismiss; after Dismiss, hand it back to the trigger.
  useEffect(() => {
    if (inline) {
      dismissRef.current?.focus();
    } else if (returnFocus.current) {
      returnFocus.current = false;
      triggerRef.current?.focus();
    }
  }, [inline]);

  const open = () => {
    const next = readyChoices();
    setChoices(next);
    setReadyOn(next[1].isoDate);
    setError(null);
    setOpen(true);
  };

  const claim = () => {
    startTransition(async () => {
      const result = await claimJobAction(jobId, readyOn);
      if (result.ok) {
        setOpen(false);
        const who = customerName ?? "The customer";
        const id = toast.success(`You claimed ${title}`, {
          description: (
            <>
              {who} now sees it's ready{" "}
              <span className="tabular-nums">{formatDay(readyOn)}</span>.
            </>
          ),
          actionProps: {
            children: "Open in My jobs",
            variant: "tertiary",
            onPress: () => {
              toast.close(id);
              router.push("/owner/jobs");
            },
          },
        });
        router.refresh();
      } else if (result.code === "taken" || result.code === "cancelled") {
        setOpen(false);
        setInline(result.code);
      } else if (result.code === "already_yours") {
        setOpen(false);
        const id = toast("You've already claimed this job", {
          actionProps: {
            children: "Open in My jobs",
            variant: "tertiary",
            onPress: () => {
              toast.close(id);
              router.push("/owner/jobs");
            },
          },
        });
        router.refresh();
      } else {
        setError(result.error);
      }
    });
  };

  if (inline) {
    return (
      <div
        role="alert"
        data-claim-taken=""
        className="flex w-full items-center gap-3 rounded-[10px] bg-background px-3.5 py-3"
      >
        <span className="grow text-sm">
          <span className="block font-medium">
            {inline === "taken"
              ? "Another owner just claimed this"
              : "The customer cancelled this order."}
          </span>
          {inline === "taken" && (
            <span className="block text-[13px] text-muted">
              It's no longer open. Nothing was claimed for you.
            </span>
          )}
        </span>
        <Button
          ref={dismissRef}
          variant="outline"
          onPress={() => {
            returnFocus.current = true;
            setInline(null);
            router.refresh();
          }}
        >
          Dismiss
        </Button>
      </div>
    );
  }

  return (
    <>
      <Button
        ref={triggerRef}
        fullWidth={fullWidth}
        aria-label={`Claim ${title}`}
        onPress={open}
      >
        Claim job
      </Button>
      <Modal.Backdrop isOpen={isOpen} onOpenChange={setOpen}>
        <Modal.Container size="md">
          <Modal.Dialog>
            <Modal.CloseTrigger />
            <Modal.Header>
              <Modal.Heading>Claim {title}?</Modal.Heading>
              {summary && (
                <p className="text-sm text-muted tabular-nums">{summary}</p>
              )}
            </Modal.Header>
            <Modal.Body className="flex flex-col gap-5">
              <RadioButtonGroup
                value={readyOn}
                onChange={setReadyOn}
                name="ready-on"
                variant="secondary"
                layout="grid"
                className="grid-cols-1 sm:grid-cols-3"
              >
                <Label className="col-span-full">
                  When will it be ready to collect?
                </Label>
                <Description className="col-span-full text-sm text-pretty">
                  The customer sees this date. You can change it later.
                </Description>
                {choices.map((c) => (
                  <RadioButtonGroup.Item key={c.id} value={c.isoDate}>
                    <RadioButtonGroup.Indicator />
                    <RadioButtonGroup.ItemContent>
                      <Label>{c.label}</Label>
                      <Description className="tabular-nums">
                        {formatDay(c.isoDate)}
                      </Description>
                    </RadioButtonGroup.ItemContent>
                  </RadioButtonGroup.Item>
                ))}
              </RadioButtonGroup>

              <ul className="flex flex-col gap-1.5 rounded-[10px] bg-background px-3.5 py-3 text-sm text-default-soft-foreground">
                <li>
                  {customerName ?? "The customer"} will see your area
                  {area ? `, ${area}` : ""}. Your address stays hidden until you
                  mark it ready.
                </li>
                <li>
                  If you can't finish it, you can release it back to the board.
                </li>
              </ul>

              <div aria-live="polite" className="empty:-mt-5">
                {error && (
                  <Alert status="danger">
                    <Alert.Indicator />
                    <Alert.Content>
                      <Alert.Title>Couldn't claim this job</Alert.Title>
                      <Alert.Description>{error}</Alert.Description>
                    </Alert.Content>
                  </Alert>
                )}
              </div>
            </Modal.Body>
            <Modal.Footer>
              <Button slot="close" variant="outline">
                Cancel
              </Button>
              <Button isPending={isPending} onPress={claim}>
                Claim job
              </Button>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </>
  );
}
