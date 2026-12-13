import { Link } from "@heroui/react";
import { modelSite } from "@web/lib/format";
import { ExternalLink } from "lucide-react";

/** "Open on Printables": a model the customer sent as a link, in a new tab. */
export function ModelLink({
  url,
  className,
}: {
  url: string;
  className?: string;
}) {
  return (
    <Link
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
    >
      Open on {modelSite(url)}
      <Link.Icon>
        <ExternalLink />
      </Link.Icon>
    </Link>
  );
}
