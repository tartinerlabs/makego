import {
  AndroidImportance,
  getPermissionsAsync,
  IosAuthorizationStatus,
  type NotificationPermissionsStatus,
  requestPermissionsAsync,
  setNotificationChannelAsync,
} from "expo-notifications";
import { useEffect, useState } from "react";
import { AppState, Platform } from "react-native";

/**
 * "undetermined": we may still show the system prompt.
 * "granted": notifications are on.
 * "denied": only the Settings app can turn them on.
 */
export type NotificationStatus = "undetermined" | "granted" | "denied";

const toStatus = (
  settings: NotificationPermissionsStatus,
): NotificationStatus => {
  if (
    settings.granted ||
    settings.ios?.status === IosAuthorizationStatus.PROVISIONAL
  ) {
    return "granted";
  }
  return settings.canAskAgain ? "undetermined" : "denied";
};

export async function getNotificationStatus() {
  return toStatus(await getPermissionsAsync());
}

/** Shows the system prompt. Call it only after the customer asked for notifications. */
export async function requestNotifications() {
  // Android 13+ shows the prompt only once a channel exists.
  if (Platform.OS === "android") {
    await setNotificationChannelAsync("default", {
      name: "Orders",
      importance: AndroidImportance.DEFAULT,
    });
  }
  return toStatus(await requestPermissionsAsync());
}

/**
 * The current permission, read again whenever the app comes back to the
 * front (the customer may have changed it in Settings). Undefined while loading.
 */
export function useNotificationStatus() {
  const [status, setStatus] = useState<NotificationStatus>();

  useEffect(() => {
    const read = () =>
      getNotificationStatus()
        .then(setStatus)
        .catch(() => setStatus("undetermined"));
    read();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") read();
    });
    return () => subscription.remove();
  }, []);

  return [status, setStatus] as const;
}
