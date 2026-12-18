"use client";

import { Avatar, Dropdown, Label } from "@heroui/react";
import { Segment, Sidebar, useSidebar } from "@heroui-pro/react";
import { BrandLogo } from "@web/components/brand-logo";
import { authClient } from "@web/lib/auth-client";
import {
  Bookmark,
  ChevronDown,
  Inbox,
  LayoutDashboard,
  ListChecks,
  LogOut,
  type LucideIcon,
  Package,
  Printer,
  ShoppingCart,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import posthog from "posthog-js";
import { type ReactNode, Suspense } from "react";

type Side = "customer" | "owner";

type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

const NAV: Record<Side, NavItem[]> = {
  customer: [
    { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
    { href: "/dashboard/saved", label: "Saved", icon: Bookmark },
    { href: "/dashboard/cart", label: "Cart", icon: ShoppingCart },
    { href: "/dashboard/orders", label: "Orders", icon: Package },
  ],
  owner: [
    { href: "/dashboard/requests", label: "Requests", icon: Inbox },
    { href: "/dashboard/jobs", label: "My jobs", icon: ListChecks },
    { href: "/dashboard/profile", label: "Profile", icon: Printer },
  ],
};

/** Trailing counts per nav href, e.g. open requests. Usually Suspense-wrapped server components. */
type NavChips = Partial<Record<string, ReactNode>>;

/** Navigation and page frame for one side of the marketplace. */
export function AppShell({
  side,
  chips,
  headerEnd,
  children,
}: {
  side: Side;
  chips?: NavChips;
  /** Shown at the right of the top bar, e.g. the notifications bell. */
  headerEnd?: ReactNode;
  children: ReactNode;
}) {
  const router = useRouter();

  return (
    <Sidebar.Provider navigate={router.push}>
      <Sidebar>
        <Sidebar.Header>
          <Brand side={side} />
          <ModeToggle side={side} />
        </Sidebar.Header>
        <Sidebar.Content>
          <NavMenu side={side} chips={chips} />
        </Sidebar.Content>
        <AccountMenu />
        <Sidebar.Rail />
      </Sidebar>
      <Sidebar.Mobile>
        <Sidebar.Header>
          <Brand side={side} />
          <ModeToggle side={side} />
        </Sidebar.Header>
        <Sidebar.Content>
          <NavMenu side={side} chips={chips} />
        </Sidebar.Content>
        <AccountMenu />
      </Sidebar.Mobile>
      <Sidebar.Main className="min-w-0 bg-background">
        <div className="flex h-14 items-center gap-3 px-4 md:px-6">
          <Sidebar.Trigger aria-label="Toggle navigation" />
          <div className="md:hidden">
            <Brand side={side} />
          </div>
          {headerEnd ? <div className="ml-auto">{headerEnd}</div> : null}
        </div>
        <div className="w-full px-4 pt-2 pb-12 md:px-8">{children}</div>
      </Sidebar.Main>
    </Sidebar.Provider>
  );
}

function Brand({ side }: { side: Side }) {
  const { collapsible, isMobile, isOpen } = useSidebar();
  return (
    <div className="flex items-center px-1 py-2">
      <Link href={NAV[side][0].href}>
        <BrandLogo compact={collapsible === "icon" && !isMobile && !isOpen} />
      </Link>
    </div>
  );
}

// POC: one account switches between the customer and owner sides.
function ModeToggle({ side }: { side: Side }) {
  const router = useRouter();
  const { collapsible, isMobile, isOpen } = useSidebar();
  if (collapsible === "icon" && !isMobile && !isOpen) return null;

  return (
    <Segment
      aria-label="Mode"
      size="sm"
      className="w-full"
      selectedKey={side}
      onSelectionChange={(key) => {
        if (key === "customer" || key === "owner")
          router.push(NAV[key][0].href);
      }}
    >
      <Segment.Item id="customer">Customer</Segment.Item>
      <Segment.Item id="owner">Maker</Segment.Item>
    </Segment>
  );
}

/** The signed-in person, with logout. */
function AccountMenu() {
  const router = useRouter();
  const { data: session } = authClient.useSession();
  if (!session) return null;
  const { name, image } = session.user;

  return (
    <Sidebar.Footer className="px-2 pt-0 pb-2">
      <Dropdown>
        <Dropdown.Trigger className="flex w-full items-center gap-2 rounded-xl px-2 py-1.5 text-left outline-none hover:bg-default">
          <Avatar size="sm">
            {image && <Avatar.Image alt={name} src={image} />}
            <Avatar.Fallback>{initials(name)}</Avatar.Fallback>
          </Avatar>
          <span
            className="truncate font-medium text-foreground text-sm"
            data-sidebar="label"
          >
            {name}
          </span>
          <ChevronDown
            className="ml-auto size-3 text-muted"
            data-sidebar="label"
          />
        </Dropdown.Trigger>
        <Dropdown.Popover placement="top start">
          <Dropdown.Menu
            aria-label="Account"
            onAction={async (key) => {
              if (key !== "logout") return;
              await authClient.signOut();
              posthog.reset();
              router.push("/login");
            }}
          >
            <Dropdown.Item id="logout" textValue="Log out" variant="danger">
              <div className="flex w-full items-center justify-between gap-2">
                <Label>Log out</Label>
                <LogOut className="size-3.5 text-danger" />
              </div>
            </Dropdown.Item>
          </Dropdown.Menu>
        </Dropdown.Popover>
      </Dropdown>
    </Sidebar.Footer>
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
    <Sidebar.Group>
      {/* Reading the URL suspends during prerender, so the fallback marks nothing current */}
      <Suspense fallback={<Menu side={side} chips={chips} />}>
        <CurrentMenu side={side} chips={chips} />
      </Suspense>
    </Sidebar.Group>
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
    <Sidebar.Menu aria-label="Navigation">
      {NAV[side].map((item) => (
        <Sidebar.MenuItem
          key={item.href}
          id={item.href}
          href={item.href}
          textValue={item.label}
          isCurrent={item.href === current}
        >
          <Sidebar.MenuIcon>
            <item.icon />
          </Sidebar.MenuIcon>
          <Sidebar.MenuLabel>{item.label}</Sidebar.MenuLabel>
          {chips?.[item.href] ? (
            <Sidebar.MenuChip>{chips[item.href]}</Sidebar.MenuChip>
          ) : null}
        </Sidebar.MenuItem>
      ))}
    </Sidebar.Menu>
  );
}

/** The item whose href is the longest prefix of the path, so /dashboard/orders/123 marks "Orders". */
function currentHref(items: NavItem[], pathname: string) {
  return items
    .filter(({ href }) => pathname === href || pathname.startsWith(`${href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;
}
