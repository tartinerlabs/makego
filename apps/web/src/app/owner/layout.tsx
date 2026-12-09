import { AppShell } from "@/components/app-shell";

export default function OwnerLayout({ children }: LayoutProps<"/owner">) {
  return <AppShell side="owner">{children}</AppShell>;
}
