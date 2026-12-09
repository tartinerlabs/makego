import { type ReactNode, Suspense } from "react";
import { AppNavbar, CurrentNavbar, type NavItem } from "./nav-links";

const customerNav: NavItem[] = [
  { href: "/orders/new", label: "New order" },
  { href: "/orders", label: "My orders" },
];

const ownerNav: NavItem[] = [
  { href: "/owner", label: "Job board" },
  { href: "/owner/jobs", label: "My jobs" },
  { href: "/owner/profile", label: "Profile and stock" },
];

/** Navigation and page frame for one side of the marketplace. */
export function AppShell({
  side,
  children,
}: {
  side: "customer" | "owner";
  children: ReactNode;
}) {
  const items = side === "owner" ? ownerNav : customerNav;

  return (
    <>
      <Suspense fallback={<AppNavbar items={items} side={side} />}>
        <CurrentNavbar items={items} side={side} />
      </Suspense>
      <main className="mx-auto w-full max-w-[1280px] flex-1 px-6 pt-8 pb-12">
        {children}
      </main>
    </>
  );
}
