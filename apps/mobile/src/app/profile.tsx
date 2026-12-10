import { Button, FieldGroup, Host, ListItem, Text } from "@expo/ui";
import { Avatar, useThemeColor, useToast } from "heroui-native";

import { customer } from "@/data/mock";

export default function ProfileScreen() {
  const { toast } = useToast();
  const accent = useThemeColor("accent");
  const danger = useThemeColor("danger");
  const comingSoon = (label: string) =>
    toast.show({ label: `${label} is coming soon` });

  return (
    <Host seedColor={accent} style={{ flex: 1 }}>
      <FieldGroup>
        <FieldGroup.Section>
          <ListItem
            leading={
              <Avatar size="lg" alt={customer.name}>
                <Avatar.Fallback>{customer.initials}</Avatar.Fallback>
              </Avatar>
            }
          >
            <Text textStyle={{ fontSize: 20, fontWeight: "600" }}>
              {customer.name}
            </Text>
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
              Used only to find owners near you. Owners see your area until they
              accept, then only this postal code.
            </Text>
          </FieldGroup.SectionFooter>
        </FieldGroup.Section>

        <FieldGroup.Section>
          <ListItem
            supportingText="Owner tools are on the MakeGo website."
            onPress={() => comingSoon("Becoming a printer owner")}
          >
            Become a printer owner
          </ListItem>
        </FieldGroup.Section>

        <FieldGroup.Section>
          <ListItem onPress={() => comingSoon("Logging out")}>
            <Text textStyle={{ color: danger }}>Log out</Text>
          </ListItem>
        </FieldGroup.Section>
      </FieldGroup>
    </Host>
  );
}
