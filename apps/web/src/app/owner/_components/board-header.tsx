import type { ReactNode } from "react";

/** Title row of the job board. The filter sits on the right when there is one. */
export function BoardHeader({
  subtitle,
  children,
}: {
  subtitle: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-[26px] leading-[1.15] font-semibold tracking-[-0.025em] md:text-[30px]">
          Job board
        </h1>
        <div className="mt-1 text-sm text-muted md:mt-1.5 md:text-[15px]">
          {subtitle}
        </div>
      </div>
      {children}
    </div>
  );
}
