"use client";

import { buttonVariants } from "@heroui/react";
import { Navbar } from "@heroui-pro/react";
import { BrandLogo } from "@web/components/brand-logo";

const SECTIONS = [
  { href: "#how", label: "How it works" },
  { href: "#makers", label: "For Makers" },
  { href: "#privacy", label: "Privacy" },
  { href: "#faq", label: "FAQ" },
];

/** Same-page section links: a plain hash change scrolls and lets the waitlist react. */
function goTo(href: string) {
  window.location.assign(href);
}

/** Marketing header: section links inline on desktop, in a menu on phones. */
export function SiteHeader() {
  return (
    <Navbar maxWidth="xl" navigate={goTo} className="border-b border-separator">
      <Navbar.Header>
        <Navbar.MenuToggle className="md:hidden" />
        <Navbar.Brand>
          <a href="#main" aria-label="Back to top">
            <BrandLogo />
          </a>
        </Navbar.Brand>
        <Navbar.Content className="hidden md:flex">
          {SECTIONS.map((s) => (
            <Navbar.Item key={s.href} href={s.href}>
              {s.label}
            </Navbar.Item>
          ))}
        </Navbar.Content>
        <Navbar.Spacer />
        <a
          href="#waitlist"
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          Join the waitlist
        </a>
      </Navbar.Header>
      <Navbar.Menu>
        {SECTIONS.map((s) => (
          <Navbar.MenuItem key={s.href} href={s.href}>
            {s.label}
          </Navbar.MenuItem>
        ))}
      </Navbar.Menu>
    </Navbar>
  );
}
