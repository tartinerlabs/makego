import brand from "@tinkroo/brand";
import Image from "next/image";
import logo from "../../../../packages/brand/assets/logo/primary.svg";
import symbol from "../../../../packages/brand/assets/symbol/orange.svg";

export function BrandLogo({ compact = false }: { compact?: boolean }) {
  return (
    <Image
      src={compact ? symbol : logo}
      alt={brand.name}
      className={compact ? "size-6" : "h-auto w-28 sm:w-32"}
      unoptimized
    />
  );
}
