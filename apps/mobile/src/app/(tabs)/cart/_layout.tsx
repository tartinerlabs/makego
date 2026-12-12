import { Stack } from "expo-router";

// Each tab root puts its own header items (account) in a Stack.Toolbar.
export default function CartLayout() {
  return (
    <Stack>
      <Stack.Screen
        name="index"
        options={{ title: "Cart", headerLargeTitle: true }}
      />
      <Stack.Screen name="choose-owners" options={{ title: "Choose makers" }} />
    </Stack>
  );
}
