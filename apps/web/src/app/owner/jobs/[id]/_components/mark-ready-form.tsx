"use client";

import {
  Alert,
  Button,
  Description,
  Label,
  ListBox,
  Select,
  Spinner,
  toast,
} from "@heroui/react";
import { useEffect, useRef, useState, useTransition } from "react";
import { markReadyAction } from "@/lib/actions";

type Props = {
  jobId: string;
  windows: string[];
  address: string;
  customerName: string;
  /** Secondary while the job hasn't started printing yet. */
  isPrimary: boolean;
};

/** Pick a pickup window, then share the address and mark the job ready. */
export function MarkReadyForm({
  jobId,
  windows,
  address,
  customerName,
  isPrimary,
}: Props) {
  const [pickupWindow, setPickupWindow] = useState<string | null>(null);
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();

  // The refresh after success unmounts this control; move focus to the Status heading
  // once the new page state is committed
  const succeeded = useRef(false);
  useEffect(
    () => () => {
      if (succeeded.current) document.getElementById("status-heading")?.focus();
    },
    [],
  );

  const markReady = () => {
    if (!pickupWindow) return;
    setError(undefined);
    startTransition(async () => {
      const result = await markReadyAction(jobId, pickupWindow);
      if (result.ok) {
        succeeded.current = true;
        toast.success(`Marked ready. Address shared with ${customerName}.`);
      } else {
        setError(result.error);
      }
    });
  };

  return (
    <div>
      <div className="flex flex-col gap-4">
        <Select
          fullWidth
          placeholder="Choose a pickup window"
          value={pickupWindow}
          onChange={(value) =>
            setPickupWindow(typeof value === "string" ? value : null)
          }
          isDisabled={isPending}
        >
          <Label>Pickup window</Label>
          <Select.Trigger>
            <Select.Value />
            <Select.Indicator />
          </Select.Trigger>
          <Description>
            Marking it ready shares your full address, {address}, and this
            window with {customerName}
            {customerName.endsWith(".") ? "" : "."}
          </Description>
          <Select.Popover>
            <ListBox>
              {windows.map((w) => (
                <ListBox.Item key={w} id={w} textValue={w}>
                  <span className="tabular-nums">{w}</span>
                  <ListBox.ItemIndicator />
                </ListBox.Item>
              ))}
            </ListBox>
          </Select.Popover>
        </Select>
        <Button
          fullWidth
          variant={isPrimary ? "primary" : "secondary"}
          isDisabled={!pickupWindow}
          isPending={isPending}
          onPress={markReady}
        >
          {({ isPending }) => (
            <>
              {isPending && <Spinner color="current" size="sm" />}
              Share address and mark ready
            </>
          )}
        </Button>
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
  );
}
