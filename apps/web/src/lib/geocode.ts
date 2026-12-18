import { cacheLife, cacheTag } from "next/cache";

export type Point = { latitude: number; longitude: number };

/**
 * Where a postal code is, or null if Google can't find it. Cached across all
 * servers and kept out of our database.
 * Throws if Google can't be reached or the key isn't set; errors aren't cached.
 */
export async function locatePostalCode(
  postalCode: string,
  country = "SG",
): Promise<Point | null> {
  "use cache: remote";
  cacheLife("max");
  // One postal code's entry can be cleared with revalidateTag
  cacheTag(`geocode:${country}:${postalCode}`);
  const key = process.env.GOOGLE_MAPS_API_KEY;
  if (!key) throw new Error("GOOGLE_MAPS_API_KEY is not set");
  // Google Geocoding API v4, by postal code within one country
  const url = new URL("https://geocode.googleapis.com/v4/geocode/address");
  url.searchParams.set("address.regionCode", country);
  url.searchParams.set("address.postalCode", postalCode);
  const response = await fetch(url, {
    headers: {
      "X-Goog-Api-Key": key,
      "X-Goog-FieldMask": "results.location,results.types",
    },
  });
  if (!response.ok)
    throw new Error(
      `Geocoding failed: ${response.status} ${await response.text()}`,
    );
  const body = (await response.json()) as {
    results?: {
      location: { latitude: number; longitude: number };
      types?: string[];
    }[];
  };
  // Only a postal code match counts, not a guess at the whole country
  const match = body.results?.find((r) => r.types?.includes("postal_code"));
  return match
    ? { latitude: match.location.latitude, longitude: match.location.longitude }
    : null;
}

/** Straight-line distance in km, to one decimal place. */
export function distanceKm(a: Point, b: Point) {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.latitude - a.latitude);
  const dLng = rad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.latitude)) *
      Math.cos(rad(b.latitude)) *
      Math.sin(dLng / 2) ** 2;
  return Math.round(6371 * 2 * Math.asin(Math.sqrt(h)) * 10) / 10;
}
