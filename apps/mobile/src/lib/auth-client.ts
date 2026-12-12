import { expoClient } from "@better-auth/expo/client";
import { createAuthClient } from "better-auth/react";
import * as SecureStore from "expo-secure-store";

export const authClient = createAuthClient({
  // The Next.js app (apps/web), which serves Better Auth at /api/auth.
  baseURL: process.env.EXPO_PUBLIC_API_URL,
  plugins: [
    // Reads the app's scheme from app.json and keeps the session in the keychain.
    expoClient({ storage: SecureStore }),
  ],
});
