import { Breadcrumbs } from "@heroui/react";
import type { Metadata } from "next";
import { MakerPicker } from "../../components/maker-picker";

export const metadata: Metadata = { title: "Choose Makers" };

export default function ChooseMakersPage() {
  return (
    <div className="flex flex-col gap-6 pt-6">
      <Breadcrumbs>
        <Breadcrumbs.Item href="/dashboard/cart">Cart</Breadcrumbs.Item>
        <Breadcrumbs.Item>Choose Makers</Breadcrumbs.Item>
      </Breadcrumbs>
      <header className="flex flex-col gap-1">
        <h1 className="font-semibold text-2xl">Choose Makers</h1>
        <p className="text-muted text-sm">
          Only Makers who can print every model in your cart are listed.
        </p>
      </header>
      <MakerPicker mode={{ kind: "cart" }} />
    </div>
  );
}
