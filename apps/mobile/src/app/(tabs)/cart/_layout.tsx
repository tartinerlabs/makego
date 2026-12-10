import { Stack } from "expo-router";

import { AccountButton } from "@/components/account-button";

export default function CartLayout() {
  return (
    <Stack screenOptions={{ headerRight: () => <AccountButton /> }}>
      <Stack.Screen
        name="index"
        options={{ title: "Cart", headerLargeTitle: true }}
      />
      <Stack.Screen name="choose-owners" options={{ title: "Choose owners" }} />
    </Stack>
  );
}
