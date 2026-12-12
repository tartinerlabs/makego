import { customer } from "@mobile/data/mock";
import { Link } from "expo-router";
import { Avatar, PressableFeedback } from "heroui-native";

export function AccountButton() {
  return (
    <Link href="/profile" asChild>
      <PressableFeedback
        accessibilityRole="button"
        accessibilityLabel="Account and profile"
        // The 40pt avatar gets a 48pt touch target.
        hitSlop={4}
      >
        <Avatar size="sm" alt={customer.name}>
          <Avatar.Fallback>{customer.initials}</Avatar.Fallback>
        </Avatar>
      </PressableFeedback>
    </Link>
  );
}
