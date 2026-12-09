import { Button, Card } from "@heroui/react";
import type { Job } from "@/lib/data/types";
import { formatBytes, formatDimensions } from "@/lib/format";

/** The model, its file and what to print it in. */
export function PrintFileCard({ job }: { job: Job }) {
  const facts = [
    { label: "Material", value: job.material.toUpperCase() },
    {
      label: "Colour",
      value: (
        <span className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="size-3 shrink-0 rounded-full border border-foreground/12"
            style={{ backgroundColor: job.colour.hex }}
          />
          {job.colour.name}
        </span>
      ),
    },
    {
      label: "Quantity",
      value: <span className="tabular-nums">{job.quantity}</span>,
    },
    {
      label: "Filament",
      value: (
        <span className="tabular-nums">≈ {job.gramsEach * job.quantity} g</span>
      ),
    },
  ];

  return (
    <Card role="region" aria-labelledby="file-heading" className="gap-4">
      <Card.Header>
        <h2 id="file-heading" className="text-[17px] font-semibold">
          Print file
        </h2>
      </Card.Header>
      <Card.Content className="gap-4">
        <div className="h-40 overflow-hidden rounded-xl bg-surface-secondary md:h-[340px]">
          <svg
            width="100%"
            height="100%"
            viewBox="80 80 480 360"
            preserveAspectRatio="xMidYMid meet"
            role="img"
            aria-label={`Preview of the ${job.title}`}
          >
            <path
              d="M120 330 L320 230 L520 330 L320 430 Z"
              className="fill-border"
            />
            <g
              style={{ color: job.colour.hex }}
              className="stroke-foreground/20"
              strokeWidth="1.5"
              strokeLinejoin="round"
            >
              <path
                d="M250 300 L330 260 L410 300 L330 340 Z"
                fill="currentColor"
              />
              <path
                d="M250 300 L330 340 L330 356 L250 316 Z"
                fill="currentColor"
                opacity="0.7"
              />
              <path
                d="M330 340 L410 300 L410 316 L330 356 Z"
                fill="currentColor"
                opacity="0.85"
              />
              <path
                d="M286 282 L366 242 L366 112 L286 152 Z"
                fill="currentColor"
              />
              <path
                d="M286 152 L366 112 L378 118 L298 158 Z"
                fill="currentColor"
                opacity="0.8"
              />
              <path
                d="M366 242 L378 248 L378 118 L366 112 Z"
                fill="currentColor"
                opacity="0.7"
              />
            </g>
          </svg>
        </div>

        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border px-3.5 py-3">
          <div className="min-w-48 flex-1">
            <div className="truncate font-medium">{job.file.name}</div>
            <div className="font-mono text-[13px] whitespace-nowrap text-muted tabular-nums">
              {formatBytes(job.file.sizeBytes)} ·{" "}
              {formatDimensions(job.file.dimensionsMm)}
            </div>
          </div>
          <div className="flex flex-col items-end gap-1">
            <Button
              variant="outline"
              isDisabled
              aria-describedby="download-soon"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
              </svg>
              Download file
            </Button>
            <span id="download-soon" className="text-xs text-muted">
              Coming soon
            </span>
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {facts.map((f) => (
            <div key={f.label} className="rounded-[10px] bg-background p-3">
              <dt className="text-[13px] text-muted">{f.label}</dt>
              <dd className="font-medium">{f.value}</dd>
            </div>
          ))}
        </dl>

        {job.notes && (
          <div className="rounded-xl border border-border p-3.5">
            <div className="mb-0.5 text-[13px] text-muted">Customer notes</div>
            <p>{job.notes}</p>
          </div>
        )}
      </Card.Content>
    </Card>
  );
}
