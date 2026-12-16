import { useOrders } from "@mobile/data/store";
import { useLocalSearchParams } from "expo-router";
import { ListGroup, Separator, Typography } from "heroui-native";
import { Fragment } from "react";
import { ScrollView, View } from "react-native";

const plural = (count: number, word: string) =>
  `${count} ${word}${count === 1 ? "" : "s"}`;

function Row({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <ListGroup.Item>
      <ListGroup.ItemContent>
        <ListGroup.ItemTitle>{label}</ListGroup.ItemTitle>
      </ListGroup.ItemContent>
      <ListGroup.ItemSuffix>
        <Typography
          color="muted"
          className={mono ? "font-mono" : "tabular-nums"}
        >
          {value}
        </Typography>
      </ListGroup.ItemSuffix>
    </ListGroup.Item>
  );
}

/** The receipt of a paid order: what was ordered, the price, the fee and how it was paid. */
export default function ReceiptScreen() {
  const { orderId } = useLocalSearchParams<{ orderId: string }>();
  const { orders } = useOrders();
  const order = orders.find((o) => o.id === orderId);
  const payment = order?.payment;

  if (!order || !payment) {
    return (
      <View className="flex-1 bg-background p-6">
        <Typography color="muted">
          There’s no receipt for this order.
        </Typography>
      </View>
    );
  }

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      className="bg-background"
      contentContainerClassName="w-full max-w-2xl self-center p-4 gap-6"
    >
      <View className="gap-1 px-1 pt-2">
        <Typography
          type="h1"
          weight="bold"
          className="tabular-nums"
          accessibilityRole="header"
        >
          {payment.total}
        </Typography>
        <Typography type="body-sm" color="muted">
          Paid with {payment.method} on {payment.at}
        </Typography>
      </View>

      <ListGroup accessibilityLabel="What you paid for">
        {order.lines.map((line, index) => (
          <Fragment key={`${line.name}-${line.material}-${line.colour}`}>
            {index > 0 ? <Separator className="mx-4" /> : null}
            <ListGroup.Item>
              <ListGroup.ItemContent>
                <ListGroup.ItemTitle>{line.name}</ListGroup.ItemTitle>
                <ListGroup.ItemDescription>
                  {line.material}, {line.colour}, {plural(line.qty, "piece")}
                </ListGroup.ItemDescription>
              </ListGroup.ItemContent>
            </ListGroup.Item>
          </Fragment>
        ))}
        {order.price ? (
          <>
            <Separator className="mx-4" />
            <Row
              label={
                order.owner
                  ? `${order.owner.name.replace(/\s+\S\.$/, "")}’s price`
                  : "Maker’s price"
              }
              value={order.price.total}
            />
          </>
        ) : null}
        <Separator className="mx-4" />
        <Row label="Service fee" value={order.serviceFee} />
      </ListGroup>

      <ListGroup accessibilityLabel="Details">
        <Row label="Order" value={order.code} mono />
        {order.owner ? (
          <>
            <Separator className="mx-4" />
            <Row
              label="Maker"
              value={`${order.owner.name}, ${order.owner.area}`}
            />
          </>
        ) : null}
        <Separator className="mx-4" />
        <Row label="Receipt number" value={payment.receiptNumber} mono />
      </ListGroup>
    </ScrollView>
  );
}
