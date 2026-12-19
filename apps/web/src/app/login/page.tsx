import { Card } from "@heroui/react";
import brand from "@tinkroo/brand";
import { BrandLogo } from "@web/components/brand-logo";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { GoogleLogin, LoginError } from "./components/google-login";

export const metadata: Metadata = {
  title: "Log in",
  alternates: { canonical: "/login" },
};

/** Printer owners log in here before using the owner pages. */
export default function LoginPage() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-8 px-6 py-12">
      <Link href="/">
        <BrandLogo />
      </Link>
      <Card className="w-full max-w-sm gap-6">
        <Card.Header>
          <Card.Title>Log in to {brand.name}</Card.Title>
          <Card.Description>
            Take print jobs from customers near you.
          </Card.Description>
        </Card.Header>
        <Card.Content className="gap-4">
          {/* Reading ?error suspends during prerender */}
          <Suspense>
            <LoginError />
          </Suspense>
          <GoogleLogin />
        </Card.Content>
      </Card>
    </main>
  );
}
