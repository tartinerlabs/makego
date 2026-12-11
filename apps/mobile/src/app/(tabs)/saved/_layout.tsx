import { Stack } from "expo-router";

// The Saved screen puts its own header items (add menu, account) in a Stack.Toolbar.
export default function SavedLayout() {
  return (
    <Stack screenOptions={{ headerLargeTitle: true }}>
      <Stack.Screen name="index" options={{ title: "Saved" }} />
    </Stack>
  );
}
