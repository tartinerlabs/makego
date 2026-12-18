"use client";

import { Alert, Button, toast } from "@heroui/react";
import { authClient } from "@web/lib/auth-client";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useTransition } from "react";
import googleG from "./google-g.png";

export function GoogleLogin() {
  const [isPending, startTransition] = useTransition();

  return (
    // Google's branding rules: the full-colour G on a light or dark button,
    // never on a brand colour, so this uses the outline variant.
    <Button
      fullWidth
      variant="outline"
      isPending={isPending}
      onPress={() =>
        startTransition(async () => {
          // Network failures throw rather than return an error.
          try {
            const { error } = await authClient.signIn.social({
              provider: "google",
              callbackURL: "/dashboard",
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
      <Image src={googleG} alt="" width={20} height={20} />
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
