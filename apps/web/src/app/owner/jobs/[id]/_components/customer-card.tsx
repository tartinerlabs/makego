import { Avatar, Button, Card } from "@heroui/react";
import type { Job } from "@/lib/data/types";

/** Who the print is for. Messaging has no backend yet. */
export function CustomerCard({
  customer,
  isCollecting,
}: {
  customer: Job["customer"];
  isCollecting: boolean;
}) {
  return (
    <Card
      role="region"
      aria-label="Customer"
      className="flex-row items-center gap-3.5"
    >
      <Avatar size="lg">
        <Avatar.Fallback>{customer.initials}</Avatar.Fallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <div className="font-medium">{customer.name}</div>
        <div className="text-[13px] text-muted">
          {isCollecting && "Collecting from you · "}
          <span className="tabular-nums">{customer.ordersCount}</span>{" "}
          {customer.ordersCount === 1 ? "order" : "orders"} on MakeGo
        </div>
      </div>
      <div className="flex flex-col items-center gap-1">
        <Button variant="outline" isDisabled aria-describedby="message-soon">
          Message
        </Button>
        <span id="message-soon" className="text-xs text-muted">
          Coming soon
        </span>
      </div>
    </Card>
  );
}
