"use client";

import {
  Button,
  Card,
  Description,
  FieldError,
  Input,
  Label,
  TextField,
  ToggleButton,
} from "@heroui/react";
import { RadioButtonGroup } from "@heroui-pro/react";
import brand from "@repo/brand";
import { Check, Printer, ShoppingBag } from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";
import { joinWaitlistAction, type WaitlistSignup } from "../actions";

type Role = "customer" | "maker";

type Interest = WaitlistSignup["interests"][number];

/** Must match waitlistInterests in the schema; the Interest type checks it. */
const INTERESTS: Interest[] = [
  "Replacement parts",
  "Cosplay & props",
  "Home & desk",
  "Gifts",
  "Tabletop minis",
];

/** Anchor the page's "Become a maker" links point at (page.tsx); it picks the maker role. */
const MAKER_ANCHOR = "become-maker";

function validateEmail(value: string) {
  const v = value.trim();
  if (!v) return "Enter your email so we can tell you when it opens.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) {
    return "That email doesn’t look complete. Check for a typo, like a missing @ or domain.";
  }
  return "";
}

/** Waitlist sign-up, saved by joinWaitlistAction. Joining again with the same email updates it. */
export function Waitlist() {
  const [role, setRole] = useState<Role | null>(null);
  const [email, setEmail] = useState("");
  const [printer, setPrinter] = useState("");
  const [area, setArea] = useState("");
  const [interests, setInterests] = useState<Interest[]>([]);
  const [error, setError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [editing, setEditing] = useState(false);
  const [addedMaker, setAddedMaker] = useState(false);
  const [isPending, startTransition] = useTransition();
  const successRef = useRef<HTMLHeadingElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const printerRef = useRef<HTMLInputElement>(null);

  const isCustomer = role === "customer";
  const isMaker = role === "maker";
  const both = isCustomer && addedMaker;
  const showPrinter = isMaker || both;

  // The hero links pick a role as they scroll here.
  useEffect(() => {
    const pick = () => {
      if (window.location.hash === `#${MAKER_ANCHOR}`) setRole("maker");
      else if (window.location.hash === "#waitlist")
        setRole((r) => r ?? "customer");
    };
    pick();
    window.addEventListener("hashchange", pick);
    return () => window.removeEventListener("hashchange", pick);
  }, []);

  useEffect(() => {
    if (submitted) successRef.current?.focus();
  }, [submitted]);

  // "Add maker details" lands on the field it just revealed.
  useEffect(() => {
    if (addedMaker && editing) printerRef.current?.focus();
  }, [addedMaker, editing]);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPending) return;
    const err = validateEmail(email);
    setError(err);
    if (err) {
      emailRef.current?.focus();
      return;
    }
    setSaveError("");
    startTransition(async () => {
      const result = await joinWaitlistAction({
        email,
        wantsPrints: isCustomer,
        isMaker: showPrinter,
        printer,
        area,
        interests: isCustomer ? interests : [],
      });
      if (!result.ok) {
        setSaveError(result.error);
        return;
      }
      setEmail((e) => e.trim());
      setEditing(false);
      setSubmitted(true);
    });
  }

  function startOver() {
    setRole(null);
    setEmail("");
    setPrinter("");
    setArea("");
    setInterests([]);
    setError("");
    setSaveError("");
    setEditing(false);
    setAddedMaker(false);
    setSubmitted(false);
  }

  if (submitted) {
    const rows = [
      {
        label: "Role",
        value: both
          ? "I want things printed, and I have a 3D printer"
          : isMaker
            ? "Maker, I have a 3D printer"
            : "I want things printed",
      },
      { label: "Email", value: email },
      ...(isCustomer
        ? [
            {
              label: "First print",
              value: interests.length ? interests.join(", ") : "Not given",
            },
          ]
        : []),
      ...(showPrinter
        ? [{ label: "Printer", value: printer.trim() || "Not given" }]
        : []),
      { label: "Area", value: area.trim() || "Not given" },
    ];
    return (
      <Card className="mg-enter gap-6 p-6 sm:p-8">
        <div className="flex flex-col gap-3">
          <span className="flex items-center gap-2 font-semibold text-success">
            <span className="mg-pop-in flex size-6 items-center justify-center rounded-full bg-success text-success-foreground">
              <Check className="size-3.5" strokeWidth={3} />
            </span>
            You're on the list
          </span>
          <h3
            ref={successRef}
            tabIndex={-1}
            className="text-2xl font-bold tracking-tight outline-none"
          >
            {both
              ? "Thanks. We’ll tell you when you can send your first print and start taking requests."
              : isMaker
                ? "Thanks. We’ll tell you when you can start taking requests."
                : "Thanks. We’ll tell you when you can send your first print."}
          </h3>
        </div>
        <dl className="flex flex-col divide-y divide-separator rounded-2xl bg-default px-4">
          {rows.map((r) => (
            <div key={r.label} className="flex gap-4 py-3">
              <dt className="w-24 shrink-0 text-muted">{r.label}</dt>
              <dd className="min-w-0 font-medium break-words">{r.value}</dd>
            </div>
          ))}
        </dl>
        <div className="flex flex-col gap-1">
          <h4 className="font-semibold">What happens next</h4>
          <p className="text-muted">
            {both
              ? `We’ll email you when ${brand.name} opens near you, with a link to download the app for iOS or Android, and a link to the maker website where you add your printer, filament and pickup postal code.`
              : isMaker
                ? `We’ll email you when ${brand.name} opens near you, with a link to the maker website where you add your printer, filament and pickup postal code.`
                : `We’ll email you when ${brand.name} opens near you, with a link to download the app for iOS or Android.`}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          {isCustomer && !addedMaker ? (
            <Button
              variant="secondary"
              onPress={() => {
                setAddedMaker(true);
                setEditing(true);
                setSubmitted(false);
              }}
            >
              Also have a printer? Add maker details
            </Button>
          ) : null}
          <Button
            variant="secondary"
            onPress={() => {
              setEditing(true);
              setSubmitted(false);
            }}
          >
            Change answers
          </Button>
        </div>
        <div className="flex flex-col gap-1 border-t border-separator pt-4">
          <p>Know someone with a 3D printer? Tell them about {brand.name}.</p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <Button variant="ghost" onPress={startOver}>
              Sign up another email
            </Button>
            <p className="text-sm text-muted">
              Your first signup stays on the list.
            </p>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card className="mg-card p-6 sm:p-8">
      <form
        noValidate
        onSubmit={submit}
        aria-busy={isPending}
        className="flex flex-col gap-8"
      >
        <RadioButtonGroup
          name="role"
          value={role ?? ""}
          onChange={(v) => {
            setRole(v as Role);
            setError("");
          }}
          className="grid gap-3 sm:grid-cols-2"
        >
          <Label className="col-span-full flex flex-col gap-1">
            <span className="text-sm font-semibold text-muted">
              Step 1 of 2
            </span>
            <span className="text-xl font-bold tracking-tight">
              Which side are you on?
            </span>
          </Label>
          <RadioButtonGroup.Item value="customer">
            <RadioButtonGroup.ItemIcon>
              <ShoppingBag />
            </RadioButtonGroup.ItemIcon>
            <RadioButtonGroup.ItemContent>
              <Label>I want things printed</Label>
              <Description>
                Use the app to send models to makers nearby
              </Description>
            </RadioButtonGroup.ItemContent>
            <RadioButtonGroup.Indicator />
          </RadioButtonGroup.Item>
          <RadioButtonGroup.Item value="maker">
            <RadioButtonGroup.ItemIcon>
              <Printer />
            </RadioButtonGroup.ItemIcon>
            <RadioButtonGroup.ItemContent>
              <Label>I have a 3D printer</Label>
              <Description>Print orders for people in your area</Description>
            </RadioButtonGroup.ItemContent>
            <RadioButtonGroup.Indicator />
          </RadioButtonGroup.Item>
        </RadioButtonGroup>

        {role ? (
          <fieldset className="mg-enter flex flex-col gap-6">
            <legend className="mb-6 flex flex-col gap-1">
              <span className="text-sm font-semibold text-muted">
                Step 2 of 2
              </span>
              <span className="text-xl font-bold tracking-tight">
                Where should we reach you?
              </span>
            </legend>
            <TextField
              fullWidth
              isRequired
              name="email"
              type="email"
              autoComplete="email"
              inputMode="email"
              value={email}
              onChange={(v) => {
                setEmail(v);
                if (error && !validateEmail(v)) setError("");
              }}
              onBlur={() => {
                if (email.trim() || error) setError(validateEmail(email));
              }}
              isInvalid={Boolean(error)}
            >
              <Label>Email</Label>
              <Input ref={emailRef} placeholder="you@example.com" />
              <FieldError>{error}</FieldError>
            </TextField>
            <div className="grid gap-6 sm:grid-cols-2">
              {showPrinter ? (
                <TextField
                  fullWidth
                  name="printer"
                  className="mg-enter"
                  value={printer}
                  onChange={setPrinter}
                >
                  <Label>Printer model (optional)</Label>
                  <Input ref={printerRef} />
                  <Description>
                    Helps us match you with jobs. The make and model are usually
                    on the printer.
                  </Description>
                </TextField>
              ) : null}
              <TextField
                fullWidth
                name="area"
                autoComplete="address-level2"
                value={area}
                onChange={setArea}
              >
                <Label>Area or neighbourhood (optional)</Label>
                <Input placeholder="e.g. Tampines" />
              </TextField>
            </div>
            {isCustomer ? (
              <fieldset className="flex flex-col gap-3">
                <legend className="mb-3 font-medium">
                  What would you print first?{" "}
                  <span className="text-muted">(optional, pick any)</span>
                </legend>
                <div className="flex flex-wrap gap-2">
                  {INTERESTS.map((label) => {
                    const on = interests.includes(label);
                    return (
                      <ToggleButton
                        key={label}
                        isSelected={on}
                        onChange={(selected) =>
                          setInterests((prev) =>
                            selected
                              ? [...prev, label]
                              : prev.filter((p) => p !== label),
                          )
                        }
                      >
                        {on ? <Check className="mg-pop-in size-4" /> : null}
                        {label}
                      </ToggleButton>
                    );
                  })}
                </div>
              </fieldset>
            ) : null}
            {editing ? (
              <p className="text-muted">
                You're already on the list. This updates your details.
              </p>
            ) : null}
            <div className="flex flex-col gap-3">
              {saveError ? (
                <p role="alert" className="font-medium text-danger">
                  {saveError}
                </p>
              ) : null}
              <Button type="submit" size="lg" fullWidth isPending={isPending}>
                {isPending
                  ? editing
                    ? "Saving…"
                    : "Joining…"
                  : editing
                    ? "Save changes"
                    : isMaker
                      ? "Join as a maker"
                      : "Join the waitlist"}
              </Button>
              <p className="text-sm text-muted">
                We'll only email you about {brand.name} opening near you.
                Nothing to pay.{" "}
                <a href="/privacy" className="text-link underline">
                  Privacy notice
                </a>
              </p>
            </div>
          </fieldset>
        ) : (
          <p className="-mt-4 text-muted">
            Choose one to continue. You can change it later.
          </p>
        )}
      </form>
    </Card>
  );
}
