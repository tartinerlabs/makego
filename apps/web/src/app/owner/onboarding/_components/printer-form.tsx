"use client";

import {
  Button,
  buttonVariants,
  Description,
  Disclosure,
  FieldError,
  Fieldset,
  Form,
  Input,
  Label,
  NumberField,
  TextField,
} from "@heroui/react";
import { savePrinterAction } from "@web/lib/actions";
import NextLink from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState, useTransition } from "react";

type Mm = [number, number, number];

type Props = {
  printer: string;
  buildVolumeMm: Mm;
  /** Where to go after saving. */
  next: string;
};

const DIMENSIONS = ["Width", "Depth", "Height"] as const;

export function PrinterForm({ printer, buildVolumeMm, next }: Props) {
  const [model, setModel] = useState(printer);
  // 0 means not set yet: show an empty field.
  const [mm, setMm] = useState<Mm>(
    () => buildVolumeMm.map((v) => (v > 0 ? v : Number.NaN)) as Mm,
  );
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  // The printer error belongs under the model; the rest under the sizes.
  const modelError = error?.startsWith("Choose") ? error : null;
  const sizeError = error && !modelError ? error : null;

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await savePrinterAction(
        model,
        mm.map((v) => (Number.isNaN(v) ? 0 : v)) as Mm,
      );
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.push(next);
    });
  }

  return (
    <Form onSubmit={submit} className="flex flex-col gap-5">
      <TextField
        name="printer"
        value={model}
        onChange={setModel}
        isInvalid={Boolean(modelError)}
        className="max-w-[480px]"
        fullWidth
      >
        <Label>Printer model</Label>
        <Input />
        <Description>For example Prusa CORE One or Bambu Lab P1S.</Description>
        <FieldError>{modelError}</FieldError>
      </TextField>

      <Fieldset>
        <Fieldset.Legend>Build volume</Fieldset.Legend>
        <Fieldset.Group className="flex flex-row flex-wrap gap-3">
          {DIMENSIONS.map((label, i) => (
            <NumberField
              key={label}
              name={label.toLowerCase()}
              value={mm[i]}
              onChange={(v) =>
                setMm((prev) => prev.map((x, j) => (j === i ? v : x)) as Mm)
              }
              minValue={1}
              formatOptions={{
                style: "unit",
                unit: "millimeter",
                maximumFractionDigits: 0,
              }}
              isInvalid={Boolean(sizeError)}
              className="w-36"
            >
              <Label>{label}</Label>
              <NumberField.Group>
                <NumberField.Input className="font-mono tabular-nums" />
              </NumberField.Group>
            </NumberField>
          ))}
        </Fieldset.Group>
        {sizeError ? (
          <p role="alert" className="text-sm text-danger">
            {sizeError}
          </p>
        ) : (
          <Description>
            Use the printable area, not the outside size. Change it if your
            printer is modified.
          </Description>
        )}
      </Fieldset>

      <Disclosure>
        <Disclosure.Heading>
          <Disclosure.Trigger>
            What's build volume?
            <Disclosure.Indicator />
          </Disclosure.Trigger>
        </Disclosure.Heading>
        <Disclosure.Content>
          <Disclosure.Body className="max-w-[560px] text-sm text-default-soft-foreground">
            The largest object your printer can make in one piece, as width,
            depth and height. A model bigger than this in any direction won't be
            sent to you.
          </Disclosure.Body>
        </Disclosure.Content>
      </Disclosure>

      <div className="flex gap-2">
        <Button type="submit" isPending={isPending}>
          Save printer
        </Button>
        <NextLink
          href="/owner/onboarding"
          className={buttonVariants({ variant: "tertiary" })}
        >
          Cancel
        </NextLink>
      </div>
    </Form>
  );
}
