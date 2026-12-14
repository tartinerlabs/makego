"use server";

import { db } from "@web/db";
import { waitlistInterests, waitlistSignups } from "@web/db/schema/waitlist";
import * as z from "zod";

const optionalText = z
  .string()
  .trim()
  .max(120)
  .transform((v) => v || null);

const signupSchema = z
  .object({
    email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
    wantsPrints: z.boolean(),
    isMaker: z.boolean(),
    printer: optionalText,
    area: optionalText,
    interests: z.array(z.enum(waitlistInterests)).max(5),
  })
  .refine((s) => s.wantsPrints || s.isMaker);

export type WaitlistSignup = z.input<typeof signupSchema>;

/** Adds the email to the waitlist, or updates its answers if it's already there. */
export async function joinWaitlistAction(
  input: WaitlistSignup,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const parsed = signupSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Some answers didn’t come through. Check them and try again.",
    };
  }
  const { email, ...answers } = parsed.data;
  const values = {
    ...answers,
    printer: answers.isMaker ? answers.printer : null,
    interests: answers.wantsPrints ? answers.interests : [],
  };
  try {
    await db
      .insert(waitlistSignups)
      .values({ email, ...values })
      .onConflictDoUpdate({ target: waitlistSignups.email, set: values });
    return { ok: true };
  } catch (error) {
    console.error("joinWaitlistAction failed", error);
    return {
      ok: false,
      error:
        "We couldn’t save that just now. Your answers are still here, so try again in a moment.",
    };
  }
}
