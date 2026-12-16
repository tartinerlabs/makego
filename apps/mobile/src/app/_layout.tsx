import "@mobile/global.css";

import { GeistMono_400Regular, useFonts } from "@expo-google-fonts/geist-mono";
import {
  CartProvider,
  OrdersProvider,
  ProfileProvider,
  SavedProvider,
} from "@mobile/data/store";
import { makeTRPCClient, TRPCProvider } from "@mobile/lib/trpc";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TRPCClientError } from "@trpc/client";
import { registerDevMenuItems } from "expo-dev-menu";
import { ObserveRoot, useObserve } from "expo-observe";
import { router, Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { HeroUINativeProvider } from "heroui-native";
import { useEffect, useState } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { Uniwind } from "uniwind";

SplashScreen.preventAutoHideAsync();

// The mockups define light values only, so the app stays light.
Uniwind.setTheme("light");

// Development builds get "Developer tools" in the Expo dev menu (shake the
// phone, or Cmd+D in the simulator).
if (__DEV__) {
  registerDevMenuItems([
    {
      name: "Developer tools",
      // navigate, not push: reuses the screen when it is already open.
      callback: () => router.navigate("/dev"),
      shouldCollapse: true,
    },
  ]).catch(() => {});
}

function RootLayout() {
  // Text uses the system font; Geist Mono is only for order and pickup codes.
  const [fontsLoaded] = useFonts({ GeistMono_400Regular });
  const { markInteractive } = useObserve();
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            // Logging in is the fix for UNAUTHORIZED, so show it straight away.
            retry: (failureCount, error) =>
              failureCount < 3 &&
              !(
                error instanceof TRPCClientError &&
                error.data?.code === "UNAUTHORIZED"
              ),
          },
        },
      }),
  );
  const [trpcClient] = useState(makeTRPCClient);

  useEffect(() => {
    if (!fontsLoaded) return;
    SplashScreen.hideAsync();
    markInteractive();
  }, [fontsLoaded, markInteractive]);

  if (!fontsLoaded) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <TRPCProvider trpcClient={trpcClient} queryClient={queryClient}>
          <HeroUINativeProvider>
            <SavedProvider>
              <ProfileProvider>
                <CartProvider>
                  <OrdersProvider>
                    <StatusBar style="dark" />
                    <Stack>
                      <Stack.Screen
                        name="(tabs)"
                        options={{ headerShown: false }}
                      />
                      <Stack.Screen
                        name="shared"
                        options={{
                          presentation: "formSheet",
                          headerShown: false,
                          sheetAllowedDetents: "fitToContents",
                          sheetGrabberVisible: true,
                        }}
                      />
                      <Stack.Screen
                        name="model/[modelId]"
                        options={{ title: "", headerBackTitle: "Saved" }}
                      />
                      <Stack.Screen
                        name="add-model"
                        options={{
                          presentation: "formSheet",
                          headerShown: false,
                          sheetAllowedDetents: "fitToContents",
                          sheetGrabberVisible: true,
                        }}
                      />
                      <Stack.Screen
                        name="rate/[orderId]"
                        options={{
                          presentation: "formSheet",
                          headerShown: false,
                          sheetAllowedDetents: "fitToContents",
                          sheetGrabberVisible: true,
                        }}
                      />
                      <Stack.Screen
                        name="add-to-cart/[modelId]"
                        options={{
                          presentation: "modal",
                          title: "Add to cart",
                        }}
                      />
                      <Stack.Screen
                        name="profile"
                        options={{ presentation: "modal", title: "Account" }}
                      />
                      <Stack.Screen
                        name="maker-setup"
                        options={{ presentation: "modal", headerShown: false }}
                      />
                      <Stack.Screen
                        name="login"
                        options={{
                          presentation: "formSheet",
                          headerShown: false,
                          sheetAllowedDetents: "fitToContents",
                          sheetGrabberVisible: true,
                        }}
                      />
                      <Stack.Screen
                        name="paste-link"
                        options={{
                          presentation: "modal",
                          title: "Paste a link",
                        }}
                      />
                      <Stack.Screen
                        name="how-to-share"
                        options={{
                          presentation: "formSheet",
                          headerShown: false,
                          sheetAllowedDetents: "fitToContents",
                          sheetGrabberVisible: true,
                        }}
                      />
                      <Stack.Screen
                        name="incoming-share"
                        options={{ headerShown: false, animation: "none" }}
                      />
                      <Stack.Screen
                        name="dev"
                        options={{
                          presentation: "modal",
                          title: "Developer tools",
                        }}
                      />
                      <Stack.Screen
                        name="postal-code"
                        options={{
                          presentation: "modal",
                          title: "Postal code",
                        }}
                      />
                    </Stack>
                  </OrdersProvider>
                </CartProvider>
              </ProfileProvider>
            </SavedProvider>
          </HeroUINativeProvider>
        </TRPCProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}

export default ObserveRoot.wrap(RootLayout);
