"use client";

import { Card, FieldError, Input, Label, Link, TextField } from "@heroui/react";
import { savePrinterAction } from "@web/lib/actions";
import type { OwnerProfile } from "@web/lib/data/types";
import { useState } from "react";
import { SaveStatus, useAutosave } from "./autosave";

type Props = Pick<OwnerProfile, "printer" | "buildVolumeMm" | "printsDone">;

export function PrinterCard({
  printer: savedPrinter,
  buildVolumeMm,
  printsDone,
}: Props) {
  const [printer, setPrinter] = useState(savedPrinter);
  const [lastSaved, setLastSaved] = useState(savedPrinter);
  const { isPending, saved, error, save } = useAutosave();
  const [w, d, h] = buildVolumeMm;

  function persist() {
    const next = printer.trim();
    if (next === lastSaved) return;
    save(async () => {
      const result = await savePrinterAction(next, buildVolumeMm);
      if (result.ok) setLastSaved(next);
      return result;
    });
  }

  return (
    <Card>
      <Card.Header className="flex-row items-start justify-between gap-4">
        <h2 className="text-[17px] font-semibold">Printer</h2>
        <SaveStatus isPending={isPending} saved={saved} />
      </Card.Header>
      <Card.Content className="gap-3.5">
        <TextField
          fullWidth
          name="printer"
          value={printer}
          onChange={setPrinter}
          onBlur={persist}
          isInvalid={Boolean(error) && !isPending}
        >
          <Label>Model</Label>
          <Input />
          <FieldError>{error}</FieldError>
        </TextField>
        <dl className="grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-background p-3">
            <dt className="text-[13px] text-muted">Build volume</dt>
            <dd className="font-mono font-medium whitespace-nowrap tabular-nums">
              {w} × {d} × {h}
            </dd>
          </div>
          <div className="rounded-xl bg-background p-3">
            <dt className="text-[13px] text-muted">Prints done</dt>
            <dd className="font-mono font-medium tabular-nums">{printsDone}</dd>
          </div>
        </dl>
        <Link href="/owner/onboarding?step=printer" className="text-sm">
          Change build volume
        </Link>
      </Card.Content>
    </Card>
  );
}
