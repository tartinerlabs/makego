import { Card } from "@heroui/react";
import { PrintersList } from "@web/app/owner/onboarding/components/printers-list";
import type { OwnerProfile } from "@web/lib/data/types";

type Props = Pick<OwnerProfile, "printers" | "printsDone">;

export function PrinterCard({ printers, printsDone }: Props) {
  return (
    <Card>
      <Card.Header>
        <h2 className="text-[17px] font-semibold">Printers</h2>
        <Card.Description>
          A request comes to you if it fits any one of them. Each needs a photo,
          which only Tinkroo sees.
        </Card.Description>
      </Card.Header>
      <Card.Content className="gap-3.5">
        <PrintersList printers={printers} fromProfile />
        <div className="rounded-xl bg-background p-3">
          <p className="text-[13px] text-muted">Prints done</p>
          <p className="font-mono font-medium tabular-nums">{printsDone}</p>
        </div>
      </Card.Content>
    </Card>
  );
}
