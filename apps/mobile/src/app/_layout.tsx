import "@/global.css";

import {
  GeistMono_400Regular,
  useFonts,
} from "@expo-google-fonts/geist-mono";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { HeroUINativeProvider } from "heroui-native";
import { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { Uniwind } from "uniwind";

import { CartProvider, OrdersProvider } from "@/data/store";

SplashScreen.preventAutoHideAsync();

// The mockups define light values only, so the app stays light.
Uniwind.setTheme("light");

export default function RootLayout() {
  // Text uses the system font; Geist Mono is only for order and pickup codes.
  const [fontsLoaded] = useFonts({ GeistMono_400Regular });

  useEffect(() => {
    if (fontsLoaded) SplashScreen.hideAsync();
  }, [fontsLoaded]);

  if (!fontsLoaded) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <HeroUINativeProvider>
        <CartProvider>
          <OrdersProvider>
            <StatusBar style="dark" />
            <Stack>
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
              <Stack.Screen
                name="shared"
                options={{
                  presentation: "formSheet",
                  headerShown: false,
                  sheetAllowedDetents: [0.6],
                }}
              />
              <Stack.Screen
                name="add-to-cart/[modelId]"
                options={{ presentation: "modal", title: "Add to cart" }}
              />
              <Stack.Screen
                name="profile"
                options={{ presentation: "modal", title: "Profile" }}
              />
            </Stack>
          </OrdersProvider>
        </CartProvider>
      </HeroUINativeProvider>
    </GestureHandlerRootView>
  );
}
