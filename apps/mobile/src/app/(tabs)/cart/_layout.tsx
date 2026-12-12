import { AccountButton } from "@mobile/components/account-button";
import { Stack } from "expo-router";

export default function CartLayout() {
  return (
    <Stack screenOptions={{ headerRight: () => <AccountButton /> }}>
      <Stack.Screen
        name="index"
        options={{ title: "Cart", headerLargeTitle: true }}
      />
      <Stack.Screen name="choose-owners" options={{ title: "Choose makers" }} />
    </Stack>
  );
}
