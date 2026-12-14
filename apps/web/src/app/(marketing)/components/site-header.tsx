"use client";

import { buttonVariants } from "@heroui/react";
import { Navbar } from "@heroui-pro/react";
import brand from "@repo/brand";
import { ArrowDown } from "lucide-react";
import { useState } from "react";

const SECTIONS = [
  { href: "#how", label: "How it works" },
  { href: "#makers", label: "For makers" },
  { href: "#privacy", label: "Privacy" },
  { href: "#faq", label: "FAQ" },
];

/** Marketing header: section links, collapsing into the Navbar's own menu on small screens. */
export function SiteHeader() {
  const [isMenuOpen, setMenuOpen] = useState(false);
  return (
    <Navbar
      className="mg-header"
      position="sticky"
      maxWidth="xl"
      shouldBlockScroll={false}
      isMenuOpen={isMenuOpen}
      onMenuOpenChange={setMenuOpen}
    >
      <Navbar.Header>
        <Navbar.MenuToggle className="md:hidden" />
        <Navbar.Brand>
          <a href="#main" className="text-xl font-extrabold tracking-tight">
            {brand.name}
          </a>
        </Navbar.Brand>
        <Navbar.Spacer />
        <Navbar.Content className="hidden md:flex">
          {SECTIONS.map((s) => (
            <Navbar.Item key={s.href} href={s.href}>
              {s.label}
              <span aria-hidden="true" className="mg-nav-arrow">
                <ArrowDown className="size-3" />
              </span>
            </Navbar.Item>
          ))}
        </Navbar.Content>
        <Navbar.Spacer />
        <a href="#waitlist" className={buttonVariants({ size: "sm" })}>
          Join the waitlist
        </a>
      </Navbar.Header>
      <Navbar.Menu>
        {SECTIONS.map((s) => (
          <Navbar.MenuItem
            key={s.href}
            href={s.href}
            onClick={() => setMenuOpen(false)}
          >
            {s.label}
          </Navbar.MenuItem>
        ))}
      </Navbar.Menu>
    </Navbar>
  );
}
