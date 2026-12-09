import type { Metadata } from "next";

export const metadata: Metadata = { title: "New order" };

export default function NewOrderPage() {
  return (
    <div>
      <h1 className="text-[26px] leading-[1.15] font-semibold tracking-[-0.025em] md:text-[30px]">
        New order
      </h1>
      <p className="mt-1 text-sm text-muted md:mt-1.5 md:text-[15px]">
        Upload a model and choose how it's printed. A printer owner near you
        picks it up.
      </p>
    </div>
  );
}
