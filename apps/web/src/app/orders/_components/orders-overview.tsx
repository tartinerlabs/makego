import { buttonVariants, Card } from "@heroui/react";
import {
  EmptyState,
  EmptyStateContent,
  EmptyStateDescription,
  EmptyStateHeader,
  EmptyStateMedia,
  EmptyStateTitle,
} from "@heroui-pro/react";
import { listMyOrders, type Order } from "@web/lib/data";
import { Box } from "lucide-react";
import Link from "next/link";
import { type OrderRow, OrdersTable } from "./orders-table";

const SG = "Asia/Singapore";
const dayKey = new Intl.DateTimeFormat("en-CA", { timeZone: SG });
const time = new Intl.DateTimeFormat("en-SG", {
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: SG,
});
const dayMonth = new Intl.DateTimeFormat("en-SG", {
  day: "numeric",
  month: "short",
  timeZone: SG,
});

/** "Today 09:12", "Yesterday" or "2 Dec", in Singapore time. */
function updatedLabel(iso: string, now: number): OrderRow["updated"] {
  const at = new Date(iso);
  const day = dayKey.format(at);
  if (day === dayKey.format(now))
    return { text: "Today", mono: time.format(at) };
  if (day === dayKey.format(now - 24 * 60 * 60 * 1000))
    return { text: "Yesterday" };
  return { mono: dayMonth.format(at) };
}

function toRow(order: Order, now: number): OrderRow {
  return {
    id: order.id,
    title: order.title,
    quantity: order.quantity,
    material: order.material.toUpperCase(),
    colour: order.colour,
    status: order.status,
    owner: order.owner
      ? `${order.owner.name} · ${order.owner.area}`
      : order.status === "requested"
        ? "Not claimed yet"
        : "Not claimed",
    updated: updatedLabel(order.updatedAt, now),
  };
}

export async function OrdersOverview() {
  const orders = await listMyOrders();

  if (orders.length === 0) {
    return (
      <Card>
        <EmptyState size="lg">
          <EmptyStateHeader>
            <EmptyStateMedia variant="icon">
              <Box />
            </EmptyStateMedia>
            <EmptyStateTitle>No orders yet</EmptyStateTitle>
            <EmptyStateDescription>
              Upload a 3D model or paste a link, and a printer owner near you
              prints it. Your orders show up here.
            </EmptyStateDescription>
          </EmptyStateHeader>
          <EmptyStateContent>
            <Link href="/orders/new" className={buttonVariants()}>
              Start an order
            </Link>
          </EmptyStateContent>
        </EmptyState>
      </Card>
    );
  }

  // Read after the data so the time is per request, not prerendered
  const now = Date.now();
  const count = (statuses: Order["status"][]) =>
    orders.filter((o) => statuses.includes(o.status)).length;
  const stats = [
    {
      label: "In progress",
      value: count(["requested", "accepted", "printing"]),
    },
    { label: "Ready to collect", value: count(["ready"]) },
    { label: "Collected", value: count(["collected"]) },
  ];

  return (
    <>
      <section
        aria-label="Summary"
        className="grid grid-cols-1 gap-3 sm:grid-cols-3 md:gap-4"
      >
        {stats.map((s) => (
          <Card key={s.label}>
            <Card.Header>
              <Card.Description>{s.label}</Card.Description>
            </Card.Header>
            <Card.Content>
              <p className="text-[26px] font-medium tabular-nums">{s.value}</p>
            </Card.Content>
          </Card>
        ))}
      </section>
      <OrdersTable orders={orders.map((o) => toRow(o, now))} />
    </>
  );
}
