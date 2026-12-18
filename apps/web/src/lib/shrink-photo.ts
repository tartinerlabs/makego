/** Longest side of a shrunk photo, in pixels. */
const PHOTO_MAX_SIDE = 1280;
/** Shrunk photo target, so a printer's three photos fit in one save. */
const PHOTO_MAX_BYTES = 250_000;

/** Shrinks a photo to a JPEG data URL of about 250 KB or less. */
export async function shrinkPhoto(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  let scale = Math.min(
    1,
    PHOTO_MAX_SIDE / Math.max(bitmap.width, bitmap.height),
  );
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No canvas");
  for (;;) {
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.85, 0.75, 0.65, 0.55]) {
      const url = canvas.toDataURL("image/jpeg", quality);
      // Decoded size of the base64 part
      if ((url.length - url.indexOf(",") - 1) * 0.75 <= PHOTO_MAX_BYTES) {
        bitmap.close();
        return url;
      }
    }
    scale *= 0.75;
  }
}
