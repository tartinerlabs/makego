import { Stack } from "expo-router";

import { AccountButton } from "@/components/account-button";

export const unstable_settings = { anchor: "index" };

export default function OrdersLayout() {
  return (
    <Stack>
      <Stack.Screen
        name="index"
        options={{
          title: "Orders",
          headerLargeTitle: true,
          headerRight: () => <AccountButton />,
        }}
      />
      <Stack.Screen name="[orderId]" options={{ title: "" }} />
      <Stack.Screen name="choose-owners" options={{ title: "" }} />
      <Stack.Screen name="chat/[orderId]" options={{ title: "" }} />
    </Stack>
  );
}
