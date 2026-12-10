import "@/global.css";

import {
  Geist_400Regular,
  Geist_500Medium,
  Geist_600SemiBold,
  useFonts,
} from "@expo-google-fonts/geist";
import { GeistMono_400Regular } from "@expo-google-fonts/geist-mono";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { HeroUINativeProvider } from "heroui-native";
import { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { Uniwind } from "uniwind";

import { CartProvider, OrdersProvider } from "@/data/store";

SplashScreen.preventAutoHideAsync();

// The mockups define light values only, so the app stays light (same as apps/web).
Uniwind.setTheme("light");

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Geist_400Regular,
    Geist_500Medium,
    Geist_600SemiBold,
    GeistMono_400Regular,
  });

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
