import { Button, FieldGroup, Host, ListItem, Text } from "@expo/ui";
import { customer } from "@mobile/data/mock";
import { authClient } from "@mobile/lib/auth-client";
import { Avatar, useThemeColor, useToast } from "heroui-native";
import { useTransition } from "react";

/** "Ru Chern Chong" → "RC". */
const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");

export default function ProfileScreen() {
  const { toast } = useToast();
  const accent = useThemeColor("accent");
  const danger = useThemeColor("danger");
  const comingSoon = (label: string) =>
    toast.show({ label: `${label} is coming soon` });
  const { data: session } = authClient.useSession();
  const [isPending, startTransition] = useTransition();
  const name = session?.user.name ?? "Not logged in";

  const login = () =>
    startTransition(async () => {
      // Network failures throw rather than return an error.
      try {
        const { error } = await authClient.signIn.social({
          provider: "google",
          callbackURL: "/profile",
        });
        if (error) toast.show({ label: error.message ?? "Couldn't log in" });
      } catch {
        toast.show({ label: "Couldn't log in" });
      }
    });

  const logout = () =>
    startTransition(async () => {
      try {
        const { error } = await authClient.signOut();
        if (error) toast.show({ label: error.message ?? "Couldn't log out" });
      } catch {
        toast.show({ label: "Couldn't log out" });
      }
    });

  return (
    <Host seedColor={accent} style={{ flex: 1 }}>
      <FieldGroup>
        <FieldGroup.Section>
          <ListItem
            leading={
              <Avatar size="lg" alt={name}>
                {session?.user.image ? (
                  <Avatar.Image source={{ uri: session.user.image }} />
                ) : null}
                <Avatar.Fallback>
                  {session ? initialsOf(session.user.name) : null}
                </Avatar.Fallback>
              </Avatar>
            }
            supportingText={session?.user.email}
          >
            <Text textStyle={{ fontSize: 20, fontWeight: "600" }}>{name}</Text>
          </ListItem>
        </FieldGroup.Section>

        <FieldGroup.Section>
          <ListItem
            supportingText={`${customer.postalCode} · ${customer.area}`}
            trailing={
              <Button
                variant="text"
                label="Edit"
                onPress={() => comingSoon("Editing your postal code")}
                style={{ height: 44 }}
              />
            }
          >
            Pickup postal code
          </ListItem>
          <FieldGroup.SectionFooter>
            <Text>
              Used only to find makers near you. Makers see your area until they
              accept, then only this postal code.
            </Text>
          </FieldGroup.SectionFooter>
        </FieldGroup.Section>

        <FieldGroup.Section>
          <ListItem
            supportingText="Maker tools are on the MakeGo website."
            onPress={() => comingSoon("Becoming a maker")}
          >
            Become a maker
          </ListItem>
        </FieldGroup.Section>

        <FieldGroup.Section>
          {session ? (
            <ListItem onPress={isPending ? undefined : logout}>
              <Text textStyle={{ color: danger }}>Log out</Text>
            </ListItem>
          ) : (
            <ListItem onPress={isPending ? undefined : login}>
              <Text textStyle={{ color: accent }}>Log in with Google</Text>
            </ListItem>
          )}
        </FieldGroup.Section>
      </FieldGroup>
    </Host>
  );
}
