import { Button, Card } from "@heroui/react";
import type { JobFile } from "@web/lib/data/types";
import { formatBytes } from "@web/lib/format";
import { Download, File as FileIcon } from "lucide-react";

/** The print files, unlocked once the owner accepted. Downloads have no backend yet. */
export function FilesCard({ files }: { files: JobFile[] }) {
  return (
    <Card role="region" aria-labelledby="files-heading" className="gap-3">
      <Card.Header className="flex-row items-center gap-3">
        <h2 id="files-heading" className="flex-1 text-[17px] font-semibold">
          Files{" "}
          <span className="font-mono font-normal text-muted tabular-nums">
            {files.length}
          </span>
        </h2>
        <Button variant="outline" isDisabled aria-describedby="download-soon">
          <Download />
          Download all
        </Button>
      </Card.Header>
      <Card.Content className="gap-2">
        <ul className="rounded-xl border border-separator">
          {files.map((f) => (
            <li
              key={f.name}
              className="flex items-center gap-3 border-b border-separator py-1.5 pr-2 pl-3.5 last:border-b-0"
            >
              <FileIcon
                aria-hidden="true"
                className="size-4 shrink-0 text-muted"
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-mono text-sm">
                  {f.name}
                </span>
                <span className="block text-[13px] text-muted">
                  {f.modelName} ·{" "}
                  <span className="font-mono tabular-nums">
                    {formatBytes(f.sizeBytes)}
                  </span>
                </span>
              </span>
              <Button
                isIconOnly
                variant="ghost"
                isDisabled
                aria-label={`Download ${f.name}`}
                aria-describedby="download-soon"
              >
                <Download />
              </Button>
            </li>
          ))}
        </ul>
        <p id="download-soon" className="text-xs text-muted">
          Downloads are coming soon.
        </p>
      </Card.Content>
    </Card>
  );
}
