"use client";

import { Stepper } from "@heroui-pro/react";
import type { OrderStatus } from "@/lib/data/types";
import { STATUS_LABEL } from "@/lib/format";

const STEPS = ["claimed", "printing", "ready", "collected"] as const;

/** Claimed → Printing → Ready to collect → Collected, with the current step marked. */
export function JobStepper({ status }: { status: OrderStatus }) {
  // Collected is the end: every step shows as done
  const current =
    status === "collected" ? STEPS.length : STEPS.indexOf(status as never);

  return (
    <Stepper
      aria-label="Job status"
      currentStep={Math.max(current, 0)}
      size="sm"
    >
      {STEPS.map((step, i) => (
        <Stepper.Step key={step}>
          <Stepper.Indicator />
          <Stepper.Content>
            <Stepper.Title>{STATUS_LABEL[step]}</Stepper.Title>
            {i === current && <Stepper.Description>Now</Stepper.Description>}
          </Stepper.Content>
          <Stepper.Separator />
        </Stepper.Step>
      ))}
    </Stepper>
  );
}
