"use client";

import { RouterProvider, ToastProvider } from "@heroui/react";
import { authClient } from "@web/lib/auth-client";
import type { Route } from "next";
import { useRouter } from "next/navigation";
import posthog from "posthog-js";
import { type ReactNode, useEffect } from "react";

/** App-wide HeroUI setup: client-side routing for HeroUI links, and one toast region. */
export function Providers({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const user = session?.user;

  // Ties PostHog events to the signed-in account (Google login lands via redirect).
  useEffect(() => {
    if (user) posthog.identify(user.id, { email: user.email, name: user.name });
  }, [user]);

  return (
    <RouterProvider
      navigate={(path, routerOptions) =>
        router.push(path as Route, routerOptions)
      }
    >
      {children}
      <ToastProvider placement="top end" />
    </RouterProvider>
  );
}
