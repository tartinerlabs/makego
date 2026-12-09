import { Card } from "@heroui/react";
import type { OwnerProfile } from "@/lib/data/types";

type Props = Pick<OwnerProfile, "printer" | "buildVolumeMm" | "printsDone">;

export function PrinterCard({ printer, buildVolumeMm, printsDone }: Props) {
  const [w, d, h] = buildVolumeMm;
  return (
    <Card>
      <Card.Header>
        <h2 className="text-[17px] font-semibold">Printer</h2>
      </Card.Header>
      <Card.Content>
        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <dt className="text-sm font-medium">Model</dt>
            <dd className="mt-1">{printer}</dd>
          </div>
          <div className="rounded-xl bg-default p-3">
            <dt className="text-[13px] text-muted">Build volume</dt>
            <dd className="font-mono font-medium whitespace-nowrap tabular-nums">
              {w} × {d} × {h}{" "}
              <span className="font-sans font-normal text-muted">mm</span>
            </dd>
          </div>
          <div className="rounded-xl bg-default p-3">
            <dt className="text-[13px] text-muted">Prints done</dt>
            <dd className="font-mono font-medium tabular-nums">{printsDone}</dd>
          </div>
        </dl>
      </Card.Content>
    </Card>
  );
}
