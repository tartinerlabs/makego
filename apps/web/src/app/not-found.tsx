import { buttonVariants, Card } from "@heroui/react";
import {
  EmptyState,
  EmptyStateContent,
  EmptyStateDescription,
  EmptyStateHeader,
  EmptyStateMedia,
  EmptyStateTitle,
} from "@heroui-pro/react";
import type { Metadata } from "next";
import Link from "next/link";
import { AppShell } from "@/components/app-shell";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <AppShell side="customer">
      <Card>
        <EmptyState size="lg">
          <EmptyStateHeader>
            <EmptyStateMedia variant="icon">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="size-6"
              >
                <circle cx="11" cy="11" r="7" />
                <path d="M20 20l-4-4" />
              </svg>
            </EmptyStateMedia>
            <EmptyStateTitle aria-level={1}>Page not found</EmptyStateTitle>
            <EmptyStateDescription>
              The page you're looking for doesn't exist or has moved.
            </EmptyStateDescription>
          </EmptyStateHeader>
          <EmptyStateContent>
            <Link href="/orders/new" className={buttonVariants()}>
              Start an order
            </Link>
          </EmptyStateContent>
        </EmptyState>
      </Card>
    </AppShell>
  );
}
