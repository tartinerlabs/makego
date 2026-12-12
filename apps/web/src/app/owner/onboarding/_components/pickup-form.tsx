"use client";

import {
  Button,
  buttonVariants,
  Description,
  FieldError,
  Form,
  Input,
  Label,
  ListBox,
  Select,
  TextField,
} from "@heroui/react";
import { updatePickupLocationAction } from "@web/lib/actions";
import NextLink from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState, useTransition } from "react";

type Props = {
  postalCode: string;
  /** Saved area, or "" before the pickup step is done. */
  area: string;
  areas: string[];
  /** Where to go after saving. */
  next: string;
};

export function PickupForm({ postalCode, area, areas, next }: Props) {
  const [code, setCode] = useState(postalCode);
  // Only asked for when we can't tell the area from the postal code.
  const [pickArea, setPickArea] = useState<string | null>(null);
  const [askArea, setAskArea] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const shownArea = code.trim() === postalCode ? area : "";

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const postal = code.trim();
    startTransition(async () => {
      const result = await updatePickupLocationAction({
        postalCode: postal,
        area: askArea && pickArea ? pickArea : undefined,
      });
      if (!result.ok) {
        // A valid code we can't place: let the owner choose the area.
        if (/^\d{6}$/.test(postal)) setAskArea(true);
        setError(result.error);
        return;
      }
      router.push(next);
    });
  }

  const codeError = error && !askArea ? error : null;
  const areaError = error && askArea && !pickArea ? error : null;

  return (
    <Form onSubmit={submit} className="flex flex-col gap-5">
      <div className="grid items-start gap-6 md:grid-cols-2">
        <div className="flex flex-col gap-2.5">
          <TextField
            name="postalCode"
            autoComplete="postal-code"
            inputMode="numeric"
            maxLength={6}
            value={code}
            onChange={(v) => {
              setCode(v);
              setAskArea(false);
              setPickArea(null);
            }}
            isInvalid={Boolean(codeError)}
            fullWidth
          >
            <Label>Pickup postal code</Label>
            <Input className="font-mono tabular-nums" />
            <Description>6 digits</Description>
            <FieldError>{codeError}</FieldError>
          </TextField>
          {askArea ? (
            <Select
              fullWidth
              value={pickArea}
              onChange={(key) => typeof key === "string" && setPickArea(key)}
              isInvalid={Boolean(areaError)}
            >
              <Label>Area</Label>
              <Select.Trigger>
                <Select.Value />
                <Select.Indicator />
              </Select.Trigger>
              <Select.Popover>
                <ListBox>
                  {areas.map((a) => (
                    <ListBox.Item key={a} id={a} textValue={a}>
                      {a}
                      <ListBox.ItemIndicator />
                    </ListBox.Item>
                  ))}
                </ListBox>
              </Select.Popover>
              <Description>Shown to customers choosing an owner</Description>
              <FieldError>{areaError}</FieldError>
            </Select>
          ) : (
            <p className="text-sm text-default-soft-foreground">
              {shownArea ? (
                <>
                  Area shown to customers:{" "}
                  <strong className="font-medium text-foreground">
                    {shownArea}
                  </strong>
                </>
              ) : (
                "We set the area customers see from your postal code."
              )}
            </p>
          )}
        </div>
        <div className="flex flex-col gap-2 rounded-xl bg-default-soft p-4 text-sm text-default-soft-foreground">
          <h3 className="font-semibold text-foreground">Who sees what</h3>
          <p>
            Before you accept: your area
            {shownArea ? ` (${shownArea})` : ""} and rough distance.
          </p>
          <p>
            After you accept: that customer also gets your pickup postal code.
          </p>
          <p>
            Never shown: your street, block or unit. Agree the exact meeting
            spot in chat.
          </p>
        </div>
      </div>
      <div className="flex gap-2">
        <Button type="submit" isPending={isPending}>
          Save pickup area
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
