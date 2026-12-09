import type { Metadata } from "next";

export const metadata: Metadata = { title: "My orders" };

export default function MyOrdersPage() {
  return (
    <div>
      <h1 className="text-[26px] leading-[1.15] font-semibold tracking-[-0.025em] md:text-[30px]">
        My orders
      </h1>
      <p className="mt-1 text-sm text-muted md:mt-1.5 md:text-[15px]">
        Track prints from submission to collection.
      </p>
    </div>
  );
}
