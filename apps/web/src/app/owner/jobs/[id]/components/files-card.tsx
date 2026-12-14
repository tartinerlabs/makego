import { Button, Card } from "@heroui/react";
import { ModelLink } from "@web/components/model-link";
import type { JobFile, OrderLine } from "@web/lib/data/types";
import { formatBytes } from "@web/lib/format";
import { Download, File as FileIcon, Link as LinkIcon } from "lucide-react";

/**
 * The print files, unlocked once the owner accepted. Downloads have no backend
 * yet. Models sent as a link have no files here: the maker gets them from the link.
 */
export function FilesCard({
  files,
  lines,
}: {
  files: JobFile[];
  lines: OrderLine[];
}) {
  const linked = lines.flatMap((l) =>
    l.sourceUrl ? [{ ...l, sourceUrl: l.sourceUrl }] : [],
  );
  return (
    <Card role="region" aria-labelledby="files-heading" className="gap-3">
      <Card.Header className="flex-row items-center gap-3">
        <h2 id="files-heading" className="flex-1 text-[17px] font-semibold">
          {files.length > 0 && (
            <>
              Files{" "}
              <span className="font-mono font-normal text-muted tabular-nums">
                {files.length}
              </span>
            </>
          )}
          {files.length > 0 && linked.length > 0 && " · "}
          {linked.length > 0 && (
            <>
              Links{" "}
              <span className="font-mono font-normal text-muted tabular-nums">
                {linked.length}
              </span>
            </>
          )}
        </h2>
        {files.length > 0 && (
          <Button variant="outline" isDisabled aria-describedby="download-soon">
            <Download />
            Download all
          </Button>
        )}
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
          {linked.map((l) => (
            <li
              key={l.id}
              className="flex items-center gap-3 border-b border-separator py-2.5 pr-3.5 pl-3.5 last:border-b-0"
            >
              <LinkIcon
                aria-hidden="true"
                className="size-4 shrink-0 text-muted"
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm">{l.name}</span>
                <span className="block text-[13px] text-muted">
                  Sent as a link. Get the files there.
                </span>
              </span>
              <ModelLink url={l.sourceUrl} className="text-sm" />
            </li>
          ))}
        </ul>
        {files.length > 0 && (
          <p id="download-soon" className="text-xs text-muted">
            Downloads are coming soon.
          </p>
        )}
      </Card.Content>
    </Card>
  );
}
