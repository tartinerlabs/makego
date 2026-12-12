import { customer } from "@mobile/data/mock";
import { authClient } from "@mobile/lib/auth-client";
import { Link } from "expo-router";
import { Avatar, PressableFeedback, Typography } from "heroui-native";

/** "Ru Chern Chong" → "RC". */
export const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");

export function AccountButton() {
  const { data, isPending } = authClient.useSession();
  // Logged in only when the session carries a user; the client can return
  // an object without one (e.g. when the API is unreachable).
  const session = data?.user ? data : null;

  if (!session && !isPending) {
    return (
      <Link href="/login" asChild>
        <PressableFeedback
          accessibilityRole="button"
          accessibilityLabel="Log in"
          className="min-h-11 min-w-11 items-center justify-center px-1"
        >
          <Typography weight="medium" className="text-link">
            Log in
          </Typography>
        </PressableFeedback>
      </Link>
    );
  }

  const name = session?.user.name || customer.name;

  return (
    <Link href="/profile" asChild>
      <PressableFeedback
        accessibilityRole="button"
        accessibilityLabel="Account"
        // The 40pt avatar gets a 48pt touch target.
        hitSlop={4}
      >
        <Avatar size="sm" alt={name}>
          {session?.user.image ? (
            <Avatar.Image source={{ uri: session.user.image }} />
          ) : null}
          {/* No initials while the session loads. */}
          <Avatar.Fallback>{session ? initialsOf(name) : null}</Avatar.Fallback>
        </Avatar>
      </PressableFeedback>
    </Link>
  );
}
