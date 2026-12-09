"use client";

import { Segment, Sidebar, useSidebar } from "@heroui-pro/react";
import {
  CirclePlus,
  LayoutGrid,
  ListChecks,
  type LucideIcon,
  Package,
  Printer,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, Suspense } from "react";

type Side = "customer" | "owner";

type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

const NAV: Record<Side, NavItem[]> = {
  customer: [
    { href: "/orders/new", label: "New order", icon: CirclePlus },
    { href: "/orders", label: "My orders", icon: Package },
  ],
  owner: [
    { href: "/owner", label: "Job board", icon: LayoutGrid },
    { href: "/owner/jobs", label: "My jobs", icon: ListChecks },
    { href: "/owner/profile", label: "Profile and stock", icon: Printer },
  ],
};

/** Navigation and page frame for one side of the marketplace. */
export function AppShell({
  side,
  children,
}: {
  side: Side;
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
          <NavMenu side={side} />
        </Sidebar.Content>
        <Sidebar.Rail />
      </Sidebar>
      <Sidebar.Mobile>
        <Sidebar.Header>
          <Brand side={side} />
          <ModeToggle side={side} />
        </Sidebar.Header>
        <Sidebar.Content>
          <NavMenu side={side} />
        </Sidebar.Content>
      </Sidebar.Mobile>
      <Sidebar.Main className="min-w-0 bg-background">
        <div className="flex h-14 items-center gap-3 px-4 md:px-6">
          <Sidebar.Trigger aria-label="Toggle navigation" />
          <div className="md:hidden">
            <Brand side={side} />
          </div>
        </div>
        <div className="mx-auto w-full max-w-[1280px] px-6 pt-2 pb-12">
          {children}
        </div>
      </Sidebar.Main>
    </Sidebar.Provider>
  );
}

function Brand({ side }: { side: Side }) {
  return (
    <div className="flex items-center gap-2.5 px-1 py-2">
      <Link
        href={NAV[side][0].href}
        className="flex items-center gap-2.5 font-semibold tracking-[-0.02em]"
      >
        <span
          aria-hidden="true"
          className="size-[22px] shrink-0 rounded-[6px] bg-foreground"
        />
        <span data-sidebar="label">MakeGo</span>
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
      <Segment.Item id="owner">Owner</Segment.Item>
    </Segment>
  );
}

function NavMenu({ side }: { side: Side }) {
  return (
    <Sidebar.Group>
      {/* Reading the URL suspends during prerender, so the fallback marks nothing current */}
      <Suspense fallback={<Menu side={side} />}>
        <CurrentMenu side={side} />
      </Suspense>
    </Sidebar.Group>
  );
}

function CurrentMenu({ side }: { side: Side }) {
  const pathname = usePathname();
  return <Menu side={side} current={currentHref(NAV[side], pathname)} />;
}

function Menu({ side, current }: { side: Side; current?: string }) {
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
        </Sidebar.MenuItem>
      ))}
    </Sidebar.Menu>
  );
}

/** The item whose href is the longest prefix of the path, so /orders/123 marks "My orders". */
function currentHref(items: NavItem[], pathname: string) {
  return items
    .filter(({ href }) => pathname === href || pathname.startsWith(`${href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;
}
