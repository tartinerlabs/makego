import { buttonVariants, Card } from "@heroui/react";
import {
  EmptyState,
  EmptyStateContent,
  EmptyStateDescription,
  EmptyStateHeader,
  EmptyStateMedia,
  EmptyStateTitle,
} from "@heroui-pro/react";
import { Search } from "lucide-react";
import Link from "next/link";

export default function NotFound() {
  return (
    <Card>
      <EmptyState size="lg">
        <EmptyStateHeader>
          <EmptyStateMedia variant="icon">
            <Search />
          </EmptyStateMedia>
          <EmptyStateTitle aria-level={1}>Page not found</EmptyStateTitle>
          <EmptyStateDescription>
            This page doesn't exist, or it may have been removed.
          </EmptyStateDescription>
        </EmptyStateHeader>
        <EmptyStateContent>
          <Link href="/dashboard/orders" className={buttonVariants()}>
            Go to Orders
          </Link>
          <Link
            href="/dashboard/saved"
            className={buttonVariants({ variant: "secondary" })}
          >
            Go to Saved
          </Link>
        </EmptyStateContent>
      </EmptyState>
    </Card>
  );
}
