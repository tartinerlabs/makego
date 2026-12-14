// Sharing to this app from another app opens "<scheme>://expo-sharing". Send it
// to the screen that saves the shared link; every other link opens as usual.
export function redirectSystemPath({ path }: { path: string }) {
  try {
    if (new URL(path).hostname === "expo-sharing") return "/incoming-share";
  } catch {
    // Not a full URL (e.g. "/saved"): open it as it is.
  }
  return path;
}
