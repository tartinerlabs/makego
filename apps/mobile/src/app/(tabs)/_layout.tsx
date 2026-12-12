import { useCart } from "@mobile/data/store";
import { NativeTabs } from "expo-router/native-tabs";
import { useThemeColor } from "heroui-native";

export default function TabsLayout() {
  const { lines } = useCart();
  // Orange marks the current tab; ink stays for buttons and selection.
  const tint = useThemeColor("link");

  return (
    <NativeTabs tintColor={tint}>
      <NativeTabs.Trigger name="saved">
        <NativeTabs.Trigger.Label>Saved</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: "bookmark", selected: "bookmark.fill" }}
          md="bookmark"
        />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="cart">
        <NativeTabs.Trigger.Label>Cart</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: "cart", selected: "cart.fill" }}
          md="shopping_cart"
        />
        {lines.length > 0 && (
          <NativeTabs.Trigger.Badge>
            {String(lines.length)}
          </NativeTabs.Trigger.Badge>
        )}
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="orders">
        <NativeTabs.Trigger.Label>Orders</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: "shippingbox", selected: "shippingbox.fill" }}
          md="package_2"
        />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
