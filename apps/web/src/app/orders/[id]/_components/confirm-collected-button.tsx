"use client";

import { Button, toast } from "@heroui/react";
import { confirmCollectedAction } from "@web/lib/actions";
import { useTransition } from "react";

/** After the owner hands over: the customer confirms they have every piece. */
export function ConfirmCollectedButton({ orderId }: { orderId: string }) {
  const [isPending, startTransition] = useTransition();

  function confirm() {
    startTransition(async () => {
      const result = await confirmCollectedAction(orderId);
      if (!result.ok) toast.danger(result.error);
    });
  }

  return (
    <Button fullWidth isPending={isPending} onPress={confirm}>
      I collected everything
    </Button>
  );
}
