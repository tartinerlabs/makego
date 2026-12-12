import { AppShell } from "@web/components/app-shell";

export default function CustomerLayout({ children }: LayoutProps<"/orders">) {
  return <AppShell side="customer">{children}</AppShell>;
}
