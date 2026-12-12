import { authClient } from "@mobile/lib/auth-client";
import { useToast } from "heroui-native";
import { useTransition } from "react";

/**
 * Logs in with Google (logging in also registers new people).
 * `onLoggedIn` runs once the session exists.
 */
export function useGoogleLogin(onLoggedIn?: () => void) {
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();

  const login = () =>
    startTransition(async () => {
      // Network failures throw rather than return an error.
      try {
        const { error } = await authClient.signIn.social({
          provider: "google",
          callbackURL: "/saved",
        });
        if (error) {
          toast.show({ label: error.message ?? "Couldn't log in" });
          return;
        }
        // Closing the Google browser also resolves without an error, so only
        // treat it as a login once a session really exists. Cancel: do nothing.
        const { data } = await authClient.getSession();
        if (data?.user) onLoggedIn?.();
      } catch {
        toast.show({ label: "Couldn't log in" });
      }
    });

  return [isPending, login] as const;
}
