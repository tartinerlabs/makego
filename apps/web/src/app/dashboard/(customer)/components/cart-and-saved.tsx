"use client";

import { buttonVariants, Card, Skeleton } from "@heroui/react";
import Link from "next/link";
import { useCustomerStore } from "./customer-store";

/** Cart and Saved live in this browser, so they're read here, not on the server. */
export function CartAndSaved() {
  const { isLoaded, cart, saved } = useCustomerStore();
  const pieces = cart.reduce((n, l) => n + l.qty, 0);

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <Card.Header>
          <Card.Title>Cart</Card.Title>
          {!isLoaded ? (
            <Skeleton className="h-4 w-32 rounded" />
          ) : (
            <Card.Description>
              {cart.length === 0
                ? "Empty"
                : `${cart.length} ${cart.length === 1 ? "model" : "models"}, ${pieces} ${pieces === 1 ? "piece" : "pieces"}`}
            </Card.Description>
          )}
        </Card.Header>
        {isLoaded && cart.length > 0 ? (
          <Card.Footer>
            <Link href="/dashboard/cart/makers" className={buttonVariants()}>
              Choose Makers
            </Link>
          </Card.Footer>
        ) : null}
      </Card>
      <Card>
        <Card.Header>
          <Card.Title>Saved</Card.Title>
          {!isLoaded ? (
            <Skeleton className="h-4 w-32 rounded" />
          ) : (
            <Card.Description>
              {saved.length === 0
                ? "Nothing saved yet"
                : `${saved.length} ${saved.length === 1 ? "model" : "models"}`}
            </Card.Description>
          )}
        </Card.Header>
        <Card.Footer>
          <Link
            href="/dashboard/saved"
            className={buttonVariants({ variant: "secondary" })}
          >
            {isLoaded && saved.length === 0 ? "Add a model" : "Go to Saved"}
          </Link>
        </Card.Footer>
      </Card>
    </div>
  );
}
