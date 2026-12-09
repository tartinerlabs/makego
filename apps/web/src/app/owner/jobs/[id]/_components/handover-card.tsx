"use client";

import {
  Alert,
  Avatar,
  Button,
  Card,
  Description,
  InputOTP,
  Label,
  REGEXP_ONLY_DIGITS,
  Spinner,
  toast,
} from "@heroui/react";
import { useEffect, useRef, useState, useTransition } from "react";
import { confirmHandoverAction } from "@/lib/actions";
import type { Person } from "@/lib/data/types";

type Props = {
  jobId: string;
  customer: Person;
  pickupWindow?: string;
};

/** Ready to collect: check the customer's code before handing the print over. */
export function HandoverCard({ jobId, customer, pickupWindow }: Props) {
  const [code, setCode] = useState("");
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();

  // The refresh after success unmounts this control; move focus to the "Handed over" heading
  // once the new page state is committed
  const succeeded = useRef(false);
  useEffect(
    () => () => {
      if (succeeded.current) document.getElementById("done-heading")?.focus();
    },
    [],
  );
  const firstName = customer.name.split(" ")[0];

  const confirm = () => {
    if (code.length !== 4) return;
    setError(undefined);
    startTransition(async () => {
      const result = await confirmHandoverAction(jobId, code);
      if (result.ok) {
        succeeded.current = true;
        toast.success("Handed over");
      } else if (
        result.code === "wrong_code" ||
        result.code === "invalid_input"
      ) {
        setError(result.error);
      } else {
        // The job changed underneath (cancelled, released, already collected);
        // the refresh may remove this card, so report it where it stays visible
        toast.danger(result.error);
      }
    });
  };

  return (
    <Card role="region" aria-labelledby="handover-heading" className="gap-4">
      <Card.Header className="flex-row items-center gap-3">
        <Avatar>
          <Avatar.Fallback>{customer.initials}</Avatar.Fallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <h2 id="handover-heading" className="text-[17px] font-semibold">
            {customer.name} is collecting
          </h2>
          {pickupWindow && (
            <Card.Description>
              <span className="tabular-nums">{pickupWindow}</span> at your place
            </Card.Description>
          )}
        </div>
      </Card.Header>

      <Card.Content className="gap-4">
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            confirm();
          }}
        >
          <div>
            <div className="flex flex-col gap-2">
              <Label id="code-label">Customer's collection code</Label>
              <InputOTP
                aria-labelledby="code-label"
                aria-describedby="code-help"
                autoComplete="one-time-code"
                maxLength={4}
                pattern={REGEXP_ONLY_DIGITS}
                value={code}
                onChange={(value) => {
                  setCode(value);
                  setError(undefined);
                }}
                isInvalid={Boolean(error)}
                isDisabled={isPending}
              >
                <InputOTP.Group>
                  <InputOTP.Slot index={0} />
                  <InputOTP.Slot index={1} />
                  <InputOTP.Slot index={2} />
                  <InputOTP.Slot index={3} />
                </InputOTP.Group>
              </InputOTP>
              <Description id="code-help">
                Ask for the 4-digit code on their order page. If it doesn't
                match, don't hand the print over.
              </Description>
            </div>
            <div aria-live="polite">
              {error && (
                <Alert status="danger" className="mt-4 bg-danger-soft">
                  <Alert.Indicator />
                  <Alert.Content>
                    <Alert.Title>{error}</Alert.Title>
                  </Alert.Content>
                </Alert>
              )}
            </div>
          </div>

          <Button
            type="submit"
            fullWidth
            isDisabled={code.length !== 4}
            isPending={isPending}
          >
            {({ isPending }) => (
              <>
                {isPending && <Spinner color="current" size="sm" />}
                Confirm collection
              </>
            )}
          </Button>
        </form>

        <div className="flex flex-col gap-2">
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="outline"
              isDisabled
              aria-describedby="handover-soon"
            >
              Message {firstName}
            </Button>
            <Button
              variant="outline"
              isDisabled
              aria-describedby="handover-soon"
            >
              Customer didn't come
            </Button>
          </div>
          <p id="handover-soon" className="text-center text-[13px] text-muted">
            Coming soon
          </p>
        </div>
      </Card.Content>
    </Card>
  );
}
