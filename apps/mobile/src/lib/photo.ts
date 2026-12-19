import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { Alert, Linking } from "react-native";

/** Photos are shrunk to this longest side, as JPEG, before sending. */
const PHOTO_MAX_SIDE = 1280;
/** Under the server's 400 KB, so a printer's three photos fit one request. */
const PHOTO_MAX_BYTES = 250_000;

/** Shrinks a picked photo to a JPEG data URL of PHOTO_MAX_BYTES or less. */
async function shrinkPhoto(uri: string, width: number, height: number) {
  const context = ImageManipulator.manipulate(uri);
  if (Math.max(width, height) > PHOTO_MAX_SIDE || !width || !height)
    context.resize(
      width >= height ? { width: PHOTO_MAX_SIDE } : { height: PHOTO_MAX_SIDE },
    );
  const image = await context.renderAsync();
  try {
    for (let compress = 0.8; compress >= 0.2; compress -= 0.15) {
      const { base64 } = await image.saveAsync({
        format: SaveFormat.JPEG,
        compress,
        base64: true,
      });
      // Base64 is 4 characters for every 3 bytes.
      if (base64 && (base64.length * 3) / 4 <= PHOTO_MAX_BYTES)
        return `data:image/jpeg;base64,${base64}`;
    }
    throw new Error("Photo too large");
  } finally {
    image.release();
    context.release();
  }
}

/** A photo file on this phone, shrunk to a JPEG data URL. */
export function photoFromFile(uri: string) {
  return shrinkPhoto(uri, 0, 0);
}

/**
 * Takes or chooses a photo and shrinks it to a JPEG data URL. Undefined if
 * the person cancelled or the camera is off (they're told how to turn it on).
 * Throws if the photo can't be read or shrunk.
 */
export async function pickPhoto(
  source: "camera" | "library",
): Promise<string | undefined> {
  const options: ImagePicker.ImagePickerOptions = {
    mediaTypes: ["images"],
    quality: 1,
  };
  let result: ImagePicker.ImagePickerResult;
  if (source === "camera") {
    // Asked only now, when they want to take a photo.
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        "Camera is off for Tinkroo",
        "To take a photo, turn on the camera for Tinkroo in Settings. Or choose a photo you already have.",
        [
          { text: "Not now", style: "cancel" },
          { text: "Open Settings", onPress: () => Linking.openSettings() },
        ],
      );
      return undefined;
    }
    result = await ImagePicker.launchCameraAsync(options);
  } else {
    // The system photo picker needs no permission.
    result = await ImagePicker.launchImageLibraryAsync(options);
  }
  if (result.canceled) return undefined;
  const asset = result.assets[0];
  return shrinkPhoto(asset.uri, asset.width, asset.height);
}
