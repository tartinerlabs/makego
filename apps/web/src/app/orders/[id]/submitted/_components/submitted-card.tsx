import { buttonVariants, Card } from "@heroui/react";
import NextLink from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode, SVGProps } from "react";
import { StatusChip } from "@/components/status-chip";
import { getMyOrder, getOrderOptions } from "@/lib/data";

function Icon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={18}
      height={18}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="mt-px shrink-0 text-foreground"
      {...props}
    />
  );
}

function NextItem({
  icon,
  children,
}: {
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <li className="flex gap-2.5">
      {icon}
      <span>{children}</span>
    </li>
  );
}

/** "Phone stand" → "phone stand", for use mid-sentence. */
const midSentence = (title: string) =>
  title.charAt(0).toLowerCase() + title.slice(1);

export async function SubmittedCard({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [order, options] = await Promise.all([
    getMyOrder(id),
    getOrderOptions(),
  ]);
  if (!order) notFound();

  const material =
    options.materials.find((m) => m.id === order.material)?.name ??
    order.material.toUpperCase();

  return (
    <Card>
      <Card.Header className="items-start gap-3" role="status">
        <span className="flex size-12 items-center justify-center rounded-full bg-success-soft text-success-soft-foreground">
          <svg
            width={24}
            height={24}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M5 12l5 5L20 7" />
          </svg>
        </span>
        <div>
          <h1
            id="submitted-h"
            className="text-[26px] leading-[1.15] font-semibold tracking-[-0.025em] md:text-[30px]"
          >
            Order submitted
          </h1>
          <Card.Description className="mt-2">
            Your {midSentence(order.title)} is on the job board for owners near{" "}
            {order.pickupArea}. Nothing else to do until an owner claims it.
          </Card.Description>
        </div>
      </Card.Header>

      <Card.Content className="gap-6">
        <div className="flex items-center gap-3 rounded-xl bg-background px-4 py-3.5">
          <span
            aria-hidden="true"
            className="size-10 shrink-0 rounded-lg border border-border"
            style={{ backgroundColor: order.colour.hex }}
          />
          <div className="min-w-0 grow">
            <div className="truncate font-medium">{order.title}</div>
            <div className="flex flex-wrap gap-x-1 text-[13px] text-muted">
              <span className="font-mono tabular-nums">{order.id}</span>
              <span>· {material}</span>
              <span>· {order.colour.name}</span>
              <span>
                · <span className="tabular-nums">×{order.quantity}</span>
              </span>
            </div>
          </div>
          <StatusChip status={order.status} />
        </div>

        <div>
          <h2 className="mb-3 text-[17px] font-semibold">What happens next</h2>
          <ul className="flex flex-col gap-3 text-sm text-default-soft-foreground">
            <NextItem
              icon={
                <Icon>
                  <circle cx="12" cy="8.5" r="3.5" />
                  <path d="M5 20c1.2-3.5 4-5 7-5s5.8 1.5 7 5" />
                </Icon>
              }
            >
              When an owner claims it, you'll see who's printing it and when
              they expect it to be ready.
            </NextItem>
            <NextItem
              icon={
                <Icon>
                  <path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" />
                  <circle cx="12" cy="9.5" r="2.5" />
                </Icon>
              }
            >
              Their address, a pickup window and your collection code appear
              once it's ready.
            </NextItem>
            <NextItem
              icon={
                <Icon>
                  <circle cx="12" cy="12" r="8.5" />
                  <path d="M12 7.5V12l3 2" />
                </Icon>
              }
            >
              If nobody claims it within a day, we'll suggest changes that bring
              in more owners.
            </NextItem>
          </ul>
        </div>
      </Card.Content>

      <Card.Footer className="flex-col gap-2.5 sm:flex-row">
        <NextLink
          href="/orders"
          className={buttonVariants({
            fullWidth: true,
            className: "sm:flex-1",
          })}
        >
          View my orders
        </NextLink>
        <NextLink
          href="/orders/new"
          className={buttonVariants({
            variant: "outline",
            fullWidth: true,
            className: "sm:flex-1",
          })}
        >
          Start another order
        </NextLink>
      </Card.Footer>
    </Card>
  );
}
