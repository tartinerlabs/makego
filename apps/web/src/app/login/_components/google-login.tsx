"use client";

import { Button } from "@heroui/react";
import { useTransition } from "react";
import { authClient } from "@/lib/auth-client";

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
