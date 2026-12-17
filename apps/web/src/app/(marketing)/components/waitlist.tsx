"use client";

import {
  Alert,
  Button,
  Card,
  Description,
  FieldError,
  Input,
  Label,
  Separator,
  Tag,
  TagGroup,
  TextField,
} from "@heroui/react";
import { RadioButtonGroup } from "@heroui-pro/react";
import brand from "@repo/brand";
import { CircleCheck, Printer, ShoppingBag } from "lucide-react";
import {
  type ReactNode,
  useEffect,
  useRef,
  useState,
  useTransition,
} from "react";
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

const ROLES: {
  value: Role;
  icon: ReactNode;
  title: string;
  description: string;
}[] = [
  {
    value: "customer",
    icon: <ShoppingBag />,
    title: "I want things printed",
    description: "Use the app to send models to Makers nearby",
  },
  {
    value: "maker",
    icon: <Printer />,
    title: "I have a 3D printer",
    description: "Print orders for people in your area",
  },
];

/** Anchor the page's "Join as a Maker" link points at (page.tsx); it picks the maker role. */
const MAKER_ANCHOR = "become-maker";

const STEP = "font-medium text-muted text-sm";
const STEP_TITLE = "font-semibold text-lg";

/** The radio input for a role, to move focus back to the form. */
function roleInput(role: Role) {
  return document.querySelector<HTMLInputElement>(
    `input[name="role"][value="${role}"]`,
  );
}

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
  const emailRef = useRef<HTMLInputElement>(null);
  const printerRef = useRef<HTMLInputElement>(null);
  /** What to focus after the next render, when the view changes under the user. */
  const focusNext = useRef<(() => HTMLElement | null) | null>(null);

  const isCustomer = role === "customer";
  const isMaker = role === "maker";
  const both = isCustomer && addedMaker;
  const showPrinter = isMaker || both;

  // The page's links pick a role as they scroll here.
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
    if (!focusNext.current) return;
    focusNext.current()?.focus();
    focusNext.current = null;
  });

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
      focusNext.current = () => document.getElementById("wl-success-h");
      setEmail((e) => e.trim());
      setEditing(false);
      setSubmitted(true);
    });
  }

  function startOver() {
    focusNext.current = () => roleInput("customer");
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

  const announce = isPending
    ? editing
      ? "Saving your changes…"
      : "Joining the waitlist…"
    : "";

  return (
    <Card>
      <Card.Content>
        {submitted ? (
          <Success
            both={both}
            isMaker={isMaker}
            isCustomer={isCustomer}
            showPrinter={showPrinter}
            email={email}
            printer={printer}
            area={area}
            interests={interests}
            onAddMaker={
              isCustomer && !addedMaker
                ? () => {
                    focusNext.current = () => printerRef.current;
                    setAddedMaker(true);
                    setEditing(true);
                    setSubmitted(false);
                  }
                : undefined
            }
            onChangeAnswers={() => {
              focusNext.current = () =>
                roleInput(isMaker ? "maker" : "customer");
              setEditing(true);
              setSubmitted(false);
            }}
            onStartOver={startOver}
          />
        ) : (
          <form
            noValidate
            onSubmit={submit}
            aria-busy={isPending}
            className="flex flex-col gap-6"
          >
            <RadioButtonGroup
              name="role"
              layout="grid"
              className="grid-cols-1 sm:grid-cols-2"
              value={role}
              onChange={(v) => {
                setRole(v as Role);
                setError("");
              }}
            >
              <Label className="col-span-full flex flex-col gap-1">
                <span aria-hidden="true" className={STEP}>
                  Step 1 of 2
                </span>
                <span className={STEP_TITLE}>
                  <span className="sr-only">Step 1 of 2: </span>
                  Which side are you on?
                </span>
              </Label>
              {ROLES.map((r) => (
                <RadioButtonGroup.Item key={r.value} value={r.value}>
                  <RadioButtonGroup.Indicator />
                  <RadioButtonGroup.ItemIcon>
                    {r.icon}
                  </RadioButtonGroup.ItemIcon>
                  <RadioButtonGroup.ItemContent>
                    <Label>{r.title}</Label>
                    <Description>{r.description}</Description>
                  </RadioButtonGroup.ItemContent>
                </RadioButtonGroup.Item>
              ))}
            </RadioButtonGroup>

            {role ? (
              <fieldset className="flex min-w-0 flex-col gap-4 border-t border-separator pt-6">
                <legend className="mb-4 flex flex-col gap-1">
                  <span aria-hidden="true" className={STEP}>
                    Step 2 of 2
                  </span>
                  <span className={STEP_TITLE}>
                    <span className="sr-only">Step 2 of 2: </span>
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
                <div className="grid gap-4 sm:grid-cols-2">
                  {showPrinter ? (
                    <TextField
                      fullWidth
                      name="printer"
                      value={printer}
                      onChange={setPrinter}
                    >
                      <Label>
                        Printer model{" "}
                        <span className="font-normal text-muted">
                          (optional)
                        </span>
                      </Label>
                      <Input ref={printerRef} />
                      <Description>
                        Helps us match you with jobs. The make and model are
                        usually on the printer.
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
                    <Label>
                      Area or neighbourhood{" "}
                      <span className="font-normal text-muted">(optional)</span>
                    </Label>
                    <Input placeholder="e.g. Tampines" />
                  </TextField>
                </div>
                {isCustomer ? (
                  <TagGroup
                    selectionMode="multiple"
                    selectedKeys={interests}
                    onSelectionChange={(keys) =>
                      setInterests(
                        keys === "all" ? INTERESTS : ([...keys] as Interest[]),
                      )
                    }
                  >
                    <Label>
                      What would you print first?{" "}
                      <span className="font-normal text-muted">
                        (optional, pick any)
                      </span>
                    </Label>
                    <TagGroup.List>
                      {INTERESTS.map((label) => (
                        <Tag key={label} id={label}>
                          {label}
                        </Tag>
                      ))}
                    </TagGroup.List>
                  </TagGroup>
                ) : null}
                {editing ? (
                  <p className="text-muted text-sm">
                    You're already on the list. This updates your details.
                  </p>
                ) : null}
                {saveError ? (
                  <Alert status="danger">
                    <Alert.Indicator />
                    <Alert.Content>
                      <Alert.Description>{saveError}</Alert.Description>
                    </Alert.Content>
                  </Alert>
                ) : null}
                <Button type="submit" size="lg" fullWidth isPending={isPending}>
                  {isPending
                    ? editing
                      ? "Saving…"
                      : "Joining…"
                    : editing
                      ? "Save changes"
                      : isMaker
                        ? "Join as a Maker"
                        : "Join the waitlist"}
                </Button>
                <p className="text-muted text-sm">
                  We'll only email you about {brand.name} opening near you.
                  Nothing to pay.{" "}
                  <a href="/privacy" className="text-link underline">
                    Privacy notice
                  </a>
                </p>
              </fieldset>
            ) : (
              <p className="text-muted text-sm">
                Choose one to continue. You can change it later.
              </p>
            )}
          </form>
        )}
        <output aria-live="polite" className="sr-only">
          {announce}
        </output>
      </Card.Content>
    </Card>
  );
}

function Success({
  both,
  isMaker,
  isCustomer,
  showPrinter,
  email,
  printer,
  area,
  interests,
  onAddMaker,
  onChangeAnswers,
  onStartOver,
}: {
  both: boolean;
  isMaker: boolean;
  isCustomer: boolean;
  showPrinter: boolean;
  email: string;
  printer: string;
  area: string;
  interests: Interest[];
  onAddMaker?: () => void;
  onChangeAnswers: () => void;
  onStartOver: () => void;
}) {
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
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <span className="flex items-center gap-2 font-semibold text-sm text-success">
          <CircleCheck aria-hidden="true" className="size-5" />
          You're on the list
        </span>
        <h3
          id="wl-success-h"
          tabIndex={-1}
          className="font-semibold text-xl text-balance outline-none"
        >
          {both
            ? "Thanks. We’ll tell you when you can send your first print and start taking requests."
            : isMaker
              ? "Thanks. We’ll tell you when you can start taking requests."
              : "Thanks. We’ll tell you when you can send your first print."}
        </h3>
      </div>
      <dl className="flex flex-col gap-3">
        {rows.map((r) => (
          <div key={r.label} className="grid gap-1 sm:grid-cols-3 sm:gap-4">
            <dt className="text-muted text-sm">{r.label}</dt>
            <dd className="break-words sm:col-span-2">{r.value}</dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-col gap-2">
        <h4 className="font-semibold">What happens next</h4>
        <p className="text-muted">
          {both
            ? `We’ll email you when ${brand.name} opens near you, with a link to download the app for iOS or Android, and a link to the Maker website where you add your printer, filament and pickup postal code.`
            : isMaker
              ? `We’ll email you when ${brand.name} opens near you, with a link to the Maker website where you add your printer, filament and pickup postal code.`
              : `We’ll email you when ${brand.name} opens near you, with a link to download the app for iOS or Android.`}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {onAddMaker ? (
          <Button variant="outline" onPress={onAddMaker}>
            Also have a printer? Add Maker details
          </Button>
        ) : null}
        <Button variant="ghost" onPress={onChangeAnswers}>
          Change answers
        </Button>
      </div>
      <p className="text-muted text-sm">
        Know someone with a 3D printer? Tell them about {brand.name}.
      </p>
      <Separator />
      <div className="flex flex-col items-start gap-1">
        <Button variant="ghost" onPress={onStartOver}>
          Sign up another email
        </Button>
        <p className="text-muted text-sm">
          Your first signup stays on the list.
        </p>
      </div>
    </div>
  );
}
