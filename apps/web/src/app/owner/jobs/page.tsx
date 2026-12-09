import type { Metadata } from "next";

export const metadata: Metadata = { title: "My jobs" };

export default function MyJobsPage() {
  return (
    <div>
      <h1 className="text-[26px] leading-[1.15] font-semibold tracking-[-0.025em] md:text-[30px]">
        My jobs
      </h1>
      <p className="mt-1 text-sm text-muted md:mt-1.5 md:text-[15px]">
        Jobs you've claimed, from printing to handover.
      </p>
    </div>
  );
}
