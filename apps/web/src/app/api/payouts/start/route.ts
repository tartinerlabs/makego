import { serializeOnboarding } from "@web/app/dashboard/(maker)/onboarding/search-params";
import { payoutsLink } from "@web/lib/data";
import { type NextRequest, NextResponse } from "next/server";
import { loadPayoutsStartSearchParams } from "./search-params";

/**
 * Sends a signed-in Maker to Stripe's hosted payouts pages. Also Stripe's
 * refresh URL on the web: an expired link lands here and gets a fresh one.
 *
 * ?kind=setup (default) or dashboard; ?from=profile to come back to Profile.
 */
export async function GET(request: NextRequest) {
  const { kind, from } = loadPayoutsStartSearchParams(request);
  const result = await payoutsLink(kind, { from: from ?? undefined });
  if (result.ok) return NextResponse.redirect(result.data.url, 303);
  const back = new URL(
    from === "profile"
      ? "/dashboard/profile"
      : serializeOnboarding("/dashboard/onboarding", {
          step: "payouts",
          payoutsError: result.error,
        }),
    request.nextUrl,
  );
  return NextResponse.redirect(back, 303);
}
