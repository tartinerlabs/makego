"use client";

import {
  Button,
  buttonVariants,
  ComboBox,
  Description,
  Disclosure,
  FieldError,
  Fieldset,
  Form,
  Input,
  Label,
  ListBox,
  NumberField,
} from "@heroui/react";
import { savePrinterAction } from "@web/lib/actions";
import type { PrinterModel } from "@web/lib/data/types";
import NextLink from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState, useTransition } from "react";

type Mm = [number, number, number];

type Props = {
  printer: string;
  buildVolumeMm: Mm;
  models: PrinterModel[];
  /** Where to go after saving. */
  next: string;
};

const DIMENSIONS = ["Width", "Depth", "Height"] as const;
const NOT_LISTED = "not-listed";
const NOT_LISTED_TEXT = "My printer isn't listed";

export function PrinterForm({ printer, buildVolumeMm, models, next }: Props) {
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
      <ComboBox
        name="printer"
        allowsCustomValue
        // "My printer isn't listed" stays at the end whatever is typed
        defaultFilter={(text, input) =>
          text === NOT_LISTED_TEXT ||
          text.toLowerCase().includes(input.toLowerCase())
        }
        inputValue={model}
        onInputChange={setModel}
        onSelectionChange={(key) => {
          if (key === NOT_LISTED) {
            setModel("");
            return;
          }
          // Fill the build volume from the printer's specs
          const picked = models.find((m) => m.name === key);
          if (picked) setMm(picked.buildVolumeMm);
        }}
        isInvalid={Boolean(modelError)}
        className="max-w-[480px]"
        fullWidth
      >
        <Label>Printer model</Label>
        <ComboBox.InputGroup>
          <Input />
          <ComboBox.Trigger />
        </ComboBox.InputGroup>
        <Description>
          Start typing, for example Prusa CORE One or Bambu Lab P1S. Not listed?
          Choose "My printer isn't listed" at the end.
        </Description>
        <FieldError>{modelError}</FieldError>
        <ComboBox.Popover>
          <ListBox>
            {models.map((m) => (
              <ListBox.Item key={m.name} id={m.name} textValue={m.name}>
                {m.name}
                <ListBox.ItemIndicator />
              </ListBox.Item>
            ))}
            <ListBox.Item id={NOT_LISTED} textValue={NOT_LISTED_TEXT}>
              {NOT_LISTED_TEXT}
            </ListBox.Item>
          </ListBox>
        </ComboBox.Popover>
      </ComboBox>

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
            Filled in from the printer's specs. Change it if yours is modified.
            Use the printable area, not the outside size.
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
