import { Stack } from "expo-router";

import { AccountButton } from "@/components/account-button";

export default function SavedLayout() {
  return (
    <Stack
      screenOptions={{
        headerLargeTitle: true,
        headerRight: () => <AccountButton />,
      }}
    >
      <Stack.Screen name="index" options={{ title: "Saved" }} />
    </Stack>
  );
}
