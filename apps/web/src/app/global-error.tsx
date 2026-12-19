"use client";

import { Button, Card } from "@heroui/react";
import {
  EmptyState,
  EmptyStateContent,
  EmptyStateDescription,
  EmptyStateHeader,
  EmptyStateMedia,
  EmptyStateTitle,
} from "@heroui-pro/react";
import { CircleAlert } from "lucide-react";
import "./globals.css";

export default function GlobalError({ retry }: { retry: () => void }) {
  return (
    <html lang="en" data-theme="light" className="light h-full antialiased">
      <body className="flex min-h-full flex-col bg-background text-foreground">
        <title>Something went wrong</title>
        <main className="flex flex-1 flex-col items-center justify-center px-6 py-12">
          <Card className="w-full max-w-lg">
            <EmptyState size="lg">
              <EmptyStateHeader>
                <EmptyStateMedia variant="icon">
                  <CircleAlert />
                </EmptyStateMedia>
                <EmptyStateTitle aria-level={1}>
                  Something went wrong
                </EmptyStateTitle>
                <EmptyStateDescription>
                  Please try again in a moment.
                </EmptyStateDescription>
              </EmptyStateHeader>
              <EmptyStateContent>
                <Button onPress={() => retry()}>Try again</Button>
              </EmptyStateContent>
            </EmptyState>
          </Card>
        </main>
      </body>
    </html>
  );
}
