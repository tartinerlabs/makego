import { AppShell } from "@web/components/app-shell";
import { getCurrentUser, getCustomerItems } from "@web/lib/data";
import { Suspense } from "react";
import { CartCount, CustomerStoreProvider } from "./components/customer-store";
import { NotificationsBell } from "./components/notifications-bell";

export default function CustomerLayout({
  children,
}: LayoutProps<"/dashboard">) {
  return (
    <CustomerStoreProvider items={getCustomerItems()}>
      <AppShell
        side="customer"
        user={getCurrentUser()}
        chips={{ "/dashboard/cart": <CartCount /> }}
        headerEnd={
          <Suspense fallback={<NotificationsBell.Fallback />}>
            <NotificationsBell />
          </Suspense>
        }
      >
        {children}
      </AppShell>
    </CustomerStoreProvider>
  );
}
