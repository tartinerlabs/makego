import { useOrders } from "@mobile/data/store";
import { useLocalSearchParams } from "expo-router";
import { ListGroup, Separator, Typography } from "heroui-native";
import { Fragment } from "react";
import { ScrollView, View } from "react-native";

const plural = (count: number, word: string) =>
  `${count} ${word}${count === 1 ? "" : "s"}`;

function Row({ label, value }: { label: string; value: string }) {
  return (
    <ListGroup.Item>
      <ListGroup.ItemContent>
        <ListGroup.ItemDescription>{label}</ListGroup.ItemDescription>
      </ListGroup.ItemContent>
      <ListGroup.ItemSuffix>
        <Typography className="tabular-nums">{value}</Typography>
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
      <View className="items-center gap-1 pt-2">
        <Typography
          type="h1"
          weight="bold"
          className="tabular-nums"
          accessibilityRole="header"
        >
          {payment.total}
        </Typography>
        <Typography type="body-sm" color="muted" className="text-center">
          Paid with {payment.method} on {payment.at}
        </Typography>
      </View>

      <ListGroup accessibilityLabel="What you ordered">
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
      </ListGroup>

      <ListGroup accessibilityLabel="Price">
        {order.price ? (
          <Row label="Maker’s price" value={order.price.total} />
        ) : null}
        <Separator className="mx-4" />
        <Row label="Service fee" value={order.serviceFee} />
        <Separator className="mx-4" />
        <ListGroup.Item>
          <ListGroup.ItemContent>
            <ListGroup.ItemTitle>Total</ListGroup.ItemTitle>
          </ListGroup.ItemContent>
          <ListGroup.ItemSuffix>
            <Typography weight="semibold" className="tabular-nums">
              {payment.total}
            </Typography>
          </ListGroup.ItemSuffix>
        </ListGroup.Item>
      </ListGroup>

      <ListGroup accessibilityLabel="Details">
        <ListGroup.Item>
          <ListGroup.ItemContent>
            <ListGroup.ItemDescription>Order</ListGroup.ItemDescription>
          </ListGroup.ItemContent>
          <ListGroup.ItemSuffix>
            <Typography className="font-mono">{order.code}</Typography>
          </ListGroup.ItemSuffix>
        </ListGroup.Item>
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
        <ListGroup.Item>
          <ListGroup.ItemContent>
            <ListGroup.ItemDescription>
              Receipt number
            </ListGroup.ItemDescription>
          </ListGroup.ItemContent>
          <ListGroup.ItemSuffix>
            <Typography className="font-mono">
              {payment.receiptNumber}
            </Typography>
          </ListGroup.ItemSuffix>
        </ListGroup.Item>
      </ListGroup>
    </ScrollView>
  );
}
