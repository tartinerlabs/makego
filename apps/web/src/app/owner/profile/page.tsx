import type { Metadata } from "next";

export const metadata: Metadata = { title: "Profile and stock" };

export default function ProfilePage() {
  return (
    <div>
      <h1 className="text-[26px] leading-[1.15] font-semibold tracking-[-0.025em] md:text-[30px]">
        Profile and stock
      </h1>
      <p className="mt-1 text-sm text-muted md:mt-1.5 md:text-[15px]">
        Customers only see materials and colours you have in stock. Changes save
        automatically.
      </p>
    </div>
  );
}
