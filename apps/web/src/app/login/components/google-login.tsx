"use client";

import { Alert, Button, toast } from "@heroui/react";
import { authClient } from "@web/lib/auth-client";
import { useSearchParams } from "next/navigation";
import { useTransition } from "react";

export function GoogleLogin() {
  const [isPending, startTransition] = useTransition();

  return (
    <Button
      fullWidth
      isPending={isPending}
      onPress={() =>
        startTransition(async () => {
          // Network failures throw rather than return an error.
          try {
            const { error } = await authClient.signIn.social({
              provider: "google",
              callbackURL: "/owner",
              // Failed Google logins come back here with ?error=<code>.
              errorCallbackURL: "/login",
            });
            if (error) toast.danger(error.message ?? "Couldn't log in");
          } catch {
            toast.danger("Couldn't log in");
          }
        })
      }
    >
      Continue with Google
    </Button>
  );
}

/** Shown when Google sent someone back to /login with ?error. */
export function LoginError() {
  if (!useSearchParams().has("error")) return null;

  return (
    <Alert status="danger">
      <Alert.Indicator />
      <Alert.Content>
        <Alert.Title>Couldn't log in</Alert.Title>
        <Alert.Description>
          Google didn't finish logging you in. Please try again.
        </Alert.Description>
      </Alert.Content>
    </Alert>
  );
}
