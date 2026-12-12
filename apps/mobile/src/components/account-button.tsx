import { authClient } from "@mobile/lib/auth-client";
import { Link, router, Stack } from "expo-router";
import { Avatar, PressableFeedback, useThemeColor } from "heroui-native";
import type { ReactElement } from "react";

/** "Ru Chern Chong" → "RC". */
export const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");

/**
 * The right side of a tab's header: any screen items first, then the account.
 * Logged out it is a native "Log in" bar button; logged in, the avatar opens
 * the account. Each item gets its own glass background.
 * Pass `showLogIn={false}` when the screen itself already asks to log in.
 */
export function AccountToolbar({
  children,
  showLogIn = true,
}: {
  children?: ReactElement;
  showLogIn?: boolean;
}) {
  const { data, isPending } = authClient.useSession();
  const link = useThemeColor("link");
  // Logged in only when the session carries a user; the client can return
  // an object without one (e.g. when the API is unreachable).
  const user = data?.user ?? null;

  const account = user ? (
    <Stack.Toolbar.View key="account" separateBackground>
      <Link href="/profile" asChild>
        <PressableFeedback
          accessibilityRole="button"
          accessibilityLabel="Account"
          // The 40pt avatar gets a 48pt touch target.
          hitSlop={4}
        >
          <Avatar size="sm" alt={user.name}>
            {user.image ? <Avatar.Image source={{ uri: user.image }} /> : null}
            <Avatar.Fallback>{initialsOf(user.name)}</Avatar.Fallback>
          </Avatar>
        </PressableFeedback>
      </Link>
    </Stack.Toolbar.View>
  ) : !isPending && showLogIn ? (
    <Stack.Toolbar.Button
      key="log-in"
      separateBackground
      tintColor={link}
      onPress={() => router.push("/login")}
    >
      Log in
    </Stack.Toolbar.Button>
  ) : null;

  return (
    <Stack.Toolbar placement="right">
      {children}
      {account}
    </Stack.Toolbar>
  );
}
