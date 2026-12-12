import { buttonVariants, Card } from "@heroui/react";
import {
  EmptyState,
  EmptyStateContent,
  EmptyStateDescription,
  EmptyStateHeader,
  EmptyStateMedia,
  EmptyStateTitle,
} from "@heroui-pro/react";
import { AppShell } from "@web/components/app-shell";
import { Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <AppShell side="customer">
      <Card>
        <EmptyState size="lg">
          <EmptyStateHeader>
            <EmptyStateMedia variant="icon">
              <Search />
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
