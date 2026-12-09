import type { Metadata } from "next";

export const metadata: Metadata = { title: "Job board" };

export default function JobBoardPage() {
  return (
    <div>
      <h1 className="text-[26px] leading-[1.15] font-semibold tracking-[-0.025em] md:text-[30px]">
        Job board
      </h1>
      <p className="mt-1 text-sm text-muted md:mt-1.5 md:text-[15px]">
        Open print jobs. Claim one and the customer collects from you.
      </p>
    </div>
  );
}
