import { Card } from "@heroui/react";
import brand from "@repo/brand";
import type { Metadata } from "next";
import { GoogleLogin } from "./components/google-login";

export const metadata: Metadata = { title: "Log in" };

/** Printer owners log in here before using the owner pages. */
export default function LoginPage() {
  return (
    <main className="flex flex-1 items-center justify-center px-6 py-12">
      <Card className="w-full max-w-sm gap-6">
        <Card.Header>
          <Card.Title>Log in to {brand.name}</Card.Title>
          <Card.Description>
            Take print jobs from customers near you.
          </Card.Description>
        </Card.Header>
        <Card.Content>
          <GoogleLogin />
        </Card.Content>
      </Card>
    </main>
  );
}
