"use client";

import { Avatar, Dropdown, Label } from "@heroui/react";
import { BrandLogo } from "@web/components/brand-logo";
import { authClient } from "@web/lib/auth-client";
import { ArrowLeftRight, LogOut } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import posthog from "posthog-js";
import { type ReactNode, Suspense } from "react";

type Side = "customer" | "owner";

type NavItem = {
  href: string;
  label: string;
};

const NAV: Record<Side, NavItem[]> = {
  customer: [
    { href: "/orders/new", label: "New order" },
    { href: "/orders", label: "My orders" },
  ],
  owner: [
    { href: "/owner", label: "Requests" },
    { href: "/owner/jobs", label: "My jobs" },
    { href: "/owner/profile", label: "Profile" },
  ],
};

/** Trailing counts per nav href, e.g. open requests. Usually Suspense-wrapped server components. */
type NavChips = Partial<Record<string, ReactNode>>;

/** Top bar and page frame for one side of the marketplace. */
export function AppShell({
  side,
  chips,
  children,
}: {
  side: Side;
  chips?: NavChips;
  children: ReactNode;
}) {
  return (
    <div data-side={side} className="min-h-dvh bg-background">
      <header className="border-b border-separator bg-surface">
        <div className="mx-auto flex h-16 max-w-[1240px] items-center gap-4 px-4 md:gap-8 md:px-8">
          <div className="flex shrink-0 items-center gap-2.5">
            <Link href={NAV[side][0].href} className="flex">
              <BrandLogo />
            </Link>
            {side === "owner" && (
              <span className="hidden rounded-lg border border-separator px-2 py-0.5 text-xs text-muted sm:inline">
                Maker
              </span>
            )}
          </div>
          <NavMenu side={side} chips={chips} />
          <AccountMenu side={side} />
        </div>
      </header>
      <main className="mx-auto w-full max-w-[1240px] px-4 pt-6 pb-12 md:px-8 md:pt-8">
        {children}
      </main>
    </div>
  );
}

/** The signed-in person: switch sides (POC: one account is both), and log out. */
function AccountMenu({ side }: { side: Side }) {
  const router = useRouter();
  const { data: session } = authClient.useSession();
  if (!session) return null;
  const { name, image } = session.user;
  const other: Side = side === "owner" ? "customer" : "owner";

  return (
    <Dropdown>
      <Dropdown.Trigger
        aria-label={`Account menu, ${name}`}
        className="shrink-0 rounded-full"
      >
        <Avatar size="sm">
          {image && <Avatar.Image alt="" src={image} />}
          <Avatar.Fallback>{initials(name)}</Avatar.Fallback>
        </Avatar>
      </Dropdown.Trigger>
      <Dropdown.Popover placement="bottom end">
        <Dropdown.Menu
          aria-label="Account"
          onAction={async (key) => {
            if (key === "switch") {
              router.push(NAV[other][0].href);
              return;
            }
            if (key !== "logout") return;
            await authClient.signOut();
            posthog.reset();
            router.push("/login");
          }}
        >
          <Dropdown.Item
            id="switch"
            textValue={other === "owner" ? "Maker mode" : "Customer mode"}
          >
            <div className="flex w-full items-center justify-between gap-2">
              <Label>
                {other === "owner" ? "Maker mode" : "Customer mode"}
              </Label>
              <ArrowLeftRight className="size-3.5 text-muted" />
            </div>
          </Dropdown.Item>
          <Dropdown.Item id="logout" textValue="Log out" variant="danger">
            <div className="flex w-full items-center justify-between gap-2">
              <Label>Log out</Label>
              <LogOut className="size-3.5 text-danger" />
            </div>
          </Dropdown.Item>
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  );
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

function NavMenu({ side, chips }: { side: Side; chips?: NavChips }) {
  return (
    // Reading the URL suspends during prerender, so the fallback marks nothing current
    <Suspense fallback={<Menu side={side} chips={chips} />}>
      <CurrentMenu side={side} chips={chips} />
    </Suspense>
  );
}

function CurrentMenu({ side, chips }: { side: Side; chips?: NavChips }) {
  const pathname = usePathname();
  return (
    <Menu
      side={side}
      chips={chips}
      current={currentHref(NAV[side], pathname)}
    />
  );
}

function Menu({
  side,
  chips,
  current,
}: {
  side: Side;
  chips?: NavChips;
  current?: string;
}) {
  return (
    <nav
      aria-label="Main"
      className="-mx-1 flex min-w-0 flex-1 gap-1 overflow-x-auto px-1"
    >
      {NAV[side].map((item) => {
        const isCurrent = item.href === current;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isCurrent ? "page" : undefined}
            className={
              isCurrent
                ? "flex shrink-0 items-center gap-1.5 rounded-lg bg-default px-3 py-2 font-medium text-link"
                : "flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-muted hover:bg-default hover:text-foreground"
            }
          >
            {item.label}
            {chips?.[item.href] ? (
              <span
                className={
                  isCurrent
                    ? "rounded-full bg-surface px-1.5 font-mono text-xs text-foreground tabular-nums empty:hidden"
                    : "rounded-full bg-default px-1.5 font-mono text-xs text-foreground tabular-nums empty:hidden"
                }
              >
                {chips[item.href]}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}

/** The item whose href is the longest prefix of the path, so /orders/123 marks "My orders". */
function currentHref(items: NavItem[], pathname: string) {
  return items
    .filter(({ href }) => pathname === href || pathname.startsWith(`${href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;
}
