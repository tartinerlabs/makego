import { AppShell } from "@web/components/app-shell";
import { type ReactNode, Suspense } from "react";
import { CartCount, CustomerStoreProvider } from "./components/customer-store";
import { NotificationsBell } from "./components/notifications-bell";

export default function CustomerLayout({ children }: { children: ReactNode }) {
  return (
    <CustomerStoreProvider>
      <AppShell
        side="customer"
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
