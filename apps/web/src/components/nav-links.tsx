"use client";

import { Navbar } from "@heroui-pro/react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

export type NavItem = { href: string; label: string };

type Props = { items: NavItem[]; side: "customer" | "owner" };

/** The item whose href is the longest prefix of the path, so /orders/123 marks "My orders". */
function currentHref(items: NavItem[], pathname: string) {
  return items
    .filter(({ href }) => pathname === href || pathname.startsWith(`${href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;
}

export function CurrentNavbar(props: Props) {
  const pathname = usePathname();
  return <AppNavbar {...props} current={currentHref(props.items, pathname)} />;
}

/** Renders without reading the URL, so it can also be the Suspense fallback. */
export function AppNavbar({
  items,
  side,
  current,
}: Props & { current?: string }) {
  const router = useRouter();

  return (
    <Navbar
      maxWidth="xl"
      navigate={router.push}
      className="border-b border-border bg-surface"
    >
      <Navbar.Header>
        <Navbar.MenuToggle className="md:hidden" />
        <Navbar.Brand>
          <Link
            href={items[0].href}
            className="flex items-center gap-2.5 font-semibold tracking-[-0.02em]"
          >
            <span
              aria-hidden="true"
              className="size-[22px] rounded-[6px] bg-foreground"
            />
            MakeGo
          </Link>
          {side === "owner" && (
            <span className="rounded-lg border border-border px-2 py-0.5 text-xs text-muted">
              Owner
            </span>
          )}
        </Navbar.Brand>
        <Navbar.Content className="hidden md:flex">
          {items.map((item) => (
            <Navbar.Item
              key={item.href}
              href={item.href}
              isCurrent={item.href === current}
            >
              {item.label}
            </Navbar.Item>
          ))}
        </Navbar.Content>
      </Navbar.Header>
      <Navbar.Menu>
        {items.map((item) => (
          <Navbar.MenuItem
            key={item.href}
            href={item.href}
            isCurrent={item.href === current}
          >
            {item.label}
          </Navbar.MenuItem>
        ))}
      </Navbar.Menu>
    </Navbar>
  );
}
