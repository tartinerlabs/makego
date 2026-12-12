"use client";

import { Button } from "@heroui/react";
import { authClient } from "@web/lib/auth-client";
import { useTransition } from "react";

export function GoogleLogin() {
  const [isPending, startTransition] = useTransition();

  return (
    <Button
      fullWidth
      isPending={isPending}
      onPress={() =>
        startTransition(async () => {
          await authClient.signIn.social({
            provider: "google",
            callbackURL: "/owner",
          });
        })
      }
    >
      Continue with Google
    </Button>
  );
}
