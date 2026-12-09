"use client";

import {
  Card,
  EmptyState,
  RouterProvider,
  SearchField,
  Table,
  useMediaQuery,
} from "@heroui/react";
import { Segment } from "@heroui-pro/react";
import { useRouter } from "next/navigation";
import { type Key, useState } from "react";
import { StatusChip } from "@/components/status-chip";
import type { Colour, OrderStatus } from "@/lib/data/types";
import { isActive } from "@/lib/format";

export type OrderRow = {
  id: string;
  title: string;
  quantity: number;
  material: string;
  colour: Colour;
  status: OrderStatus;
  owner: string;
  /** Pre-formatted on the server so it matches the request time. */
  updated: { text?: string; mono?: string };
};

type Filter = "all" | "active" | "collected";

type ColumnId = "order" | "material" | "status" | "owner" | "updated";

const COLUMNS: { id: ColumnId; name: string; className?: string }[] = [
  { id: "order", name: "Order" },
  { id: "material", name: "Material and colour" },
  { id: "status", name: "Status", className: "max-md:w-36" },
  { id: "owner", name: "Owner" },
  { id: "updated", name: "Updated", className: "text-right" },
];

// Phones show only these, so the header keeps its rounded ends.
const PHONE_COLUMNS = COLUMNS.filter(
  (c) => c.id === "order" || c.id === "status",
);

const FILTERS: { id: Filter; label: string; test: (o: OrderRow) => boolean }[] =
  [
    { id: "all", label: "All", test: () => true },
    { id: "active", label: "Active", test: isActive },
    {
      id: "collected",
      label: "Collected",
      test: (o) => o.status === "collected",
    },
  ];

export function OrdersTable({ orders }: { orders: OrderRow[] }) {
  const router = useRouter();
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const isDesktop = useMediaQuery("(min-width: 768px)", {
    defaultValue: true,
    initializeWithValue: false,
  });
  const columns = isDesktop ? COLUMNS : PHONE_COLUMNS;

  const q = query.trim().toLowerCase();
  const test = FILTERS.find((f) => f.id === filter)?.test ?? (() => true);
  const visible = orders.filter(
    (o) =>
      test(o) &&
      (!q ||
        o.title.toLowerCase().includes(q) ||
        o.id.toLowerCase().includes(q)),
  );

  return (
    <Card className="gap-0 overflow-hidden p-0">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-4 md:px-6">
        <Segment
          aria-label="Filter orders"
          selectedKey={filter}
          onSelectionChange={(key: Key) => setFilter(key as Filter)}
        >
          {FILTERS.map((f) => (
            <Segment.Item key={f.id} id={f.id}>
              {f.label}
              <span className="text-muted tabular-nums">
                {orders.filter(f.test).length}
              </span>
            </Segment.Item>
          ))}
        </Segment>
        <SearchField
          aria-label="Search orders"
          value={query}
          onChange={setQuery}
          className="w-full sm:w-64"
        >
          <SearchField.Group>
            <SearchField.SearchIcon />
            <SearchField.Input placeholder="Search orders" />
            <SearchField.ClearButton />
          </SearchField.Group>
        </SearchField>
      </div>
      <p className="sr-only" aria-live="polite">
        {visible.length === 1 ? "1 order" : `${visible.length} orders`} shown
      </p>
      <RouterProvider navigate={router.push}>
        <Table variant="secondary">
          <Table.ScrollContainer>
            <Table.Content
              aria-label="Orders"
              // Fixed layout lets titles truncate on phones
              className="max-md:table-fixed md:min-w-[860px]"
            >
              <Table.Header columns={columns}>
                {(c) => (
                  <Table.Column
                    id={c.id}
                    isRowHeader={c.id === "order"}
                    className={c.className}
                  >
                    {c.name}
                  </Table.Column>
                )}
              </Table.Header>
              <Table.Body
                items={visible}
                dependencies={[columns]}
                renderEmptyState={() => (
                  <EmptyState className="flex w-full flex-col items-center justify-center gap-4 py-10 text-center">
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                      aria-hidden="true"
                      className="size-6 text-muted"
                    >
                      <circle cx="11" cy="11" r="6.5" />
                      <path d="M20 20l-4.4-4.4" />
                    </svg>
                    <span className="text-sm text-muted">
                      No orders match your search.
                    </span>
                  </EmptyState>
                )}
              >
                {(o) => (
                  <Table.Row id={o.id} href={`/orders/${o.id}`}>
                    <Table.Collection items={columns}>
                      {(c) => <Table.Cell>{renderCell(o, c.id)}</Table.Cell>}
                    </Table.Collection>
                  </Table.Row>
                )}
              </Table.Body>
            </Table.Content>
          </Table.ScrollContainer>
        </Table>
      </RouterProvider>
    </Card>
  );
}

function renderCell(o: OrderRow, column: ColumnId) {
  switch (column) {
    case "order":
      return (
        <div className="flex min-w-0 items-center gap-3">
          <span
            aria-hidden="true"
            className="size-10 shrink-0 rounded-xl border border-border"
            style={{ backgroundColor: o.colour.hex }}
          />
          <span className="min-w-0">
            <span className="block truncate font-medium">{o.title}</span>
            <span className="block text-[13px] text-muted tabular-nums">
              <span className="font-mono">{o.id}</span> · qty {o.quantity}
            </span>
          </span>
        </div>
      );
    case "material":
      return (
        <span className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="size-3 shrink-0 rounded-full border border-border"
            style={{ backgroundColor: o.colour.hex }}
          />
          {o.material} · {o.colour.name}
        </span>
      );
    case "status":
      return <StatusChip status={o.status} />;
    case "owner":
      return <span className="text-muted">{o.owner}</span>;
    case "updated":
      return (
        <span className="block text-right text-[13px] text-muted tabular-nums">
          {[o.updated.text, o.updated.mono].filter(Boolean).join(" ")}
        </span>
      );
  }
}
