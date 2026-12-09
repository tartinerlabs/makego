"use client";

import { Breadcrumbs, RouterProvider } from "@heroui/react";
import { useRouter } from "next/navigation";

export function OrderBreadcrumbs({ id }: { id: string }) {
  const router = useRouter();
  return (
    <RouterProvider navigate={router.push}>
      <Breadcrumbs className="mb-3 text-[13px]">
        <Breadcrumbs.Item href="/orders">My orders</Breadcrumbs.Item>
        <Breadcrumbs.Item>
          <span className="font-mono tabular-nums">{id}</span>
        </Breadcrumbs.Item>
      </Breadcrumbs>
    </RouterProvider>
  );
}
