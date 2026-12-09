import { Card, Skeleton } from "@heroui/react";
import type { Metadata } from "next";
import { Suspense } from "react";
import type { Colour } from "@/lib/data";
import { getMyOwnerProfile, getOrderOptions } from "@/lib/data";
import { AcceptJobsCard } from "./_components/accept-jobs-card";
import { PickupCard } from "./_components/pickup-card";
import { PrinterCard } from "./_components/printer-card";
import { StockCard } from "./_components/stock-card";

export const metadata: Metadata = { title: "Profile and stock" };

export default function ProfilePage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4 md:flex-nowrap md:items-start">
        <div className="min-w-0 flex-1">
          <h1 className="text-[26px] leading-[1.15] font-semibold tracking-[-0.025em] md:text-[30px]">
            Profile and stock
          </h1>
          <p className="mt-1 text-sm text-muted md:mt-1.5 md:text-[15px]">
            Customers only see materials and colours you have in stock. Changes
            save automatically.
          </p>
        </div>
        <Suspense
          fallback={
            <Skeleton className="h-24 w-full rounded-2xl md:w-80 md:shrink-0" />
          }
        >
          <AcceptJobs />
        </Suspense>
      </div>
      <Suspense fallback={<SectionsSkeleton />}>
        <ProfileSections />
      </Suspense>
    </div>
  );
}

async function AcceptJobs() {
  const profile = await getMyOwnerProfile();
  return <AcceptJobsCard initialOn={profile.acceptingJobs} />;
}

async function ProfileSections() {
  const [profile, options] = await Promise.all([
    getMyOwnerProfile(),
    getOrderOptions(),
  ]);

  // The full palette isn't exposed yet: offer the colours customers can order
  // plus any the owner already stocks.
  const palette = new Map<string, Colour>();
  for (const c of options.colours) palette.set(c.id, c);
  for (const s of profile.stock)
    for (const c of s.colours) if (!palette.has(c.id)) palette.set(c.id, c);

  return (
    <>
      <StockCard
        materials={options.materials}
        stock={profile.stock}
        palette={[...palette.values()]}
      />
      <div className="grid gap-6 md:grid-cols-2">
        <PickupCard
          area={profile.area}
          address={profile.address}
          areas={options.areas}
        />
        <PrinterCard
          printer={profile.printer}
          buildVolumeMm={profile.buildVolumeMm}
          printsDone={profile.printsDone}
        />
      </div>
    </>
  );
}

function SectionsSkeleton() {
  return (
    <>
      <Card aria-hidden="true" className="gap-4">
        <Skeleton className="h-5 w-40 rounded-lg" />
        <Skeleton className="h-4 w-3/4 rounded-lg" />
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-10 w-full rounded-lg" />
        ))}
      </Card>
      <div className="grid gap-6 md:grid-cols-2">
        {[0, 1].map((i) => (
          <Card key={i} aria-hidden="true" className="gap-4">
            <Skeleton className="h-5 w-32 rounded-lg" />
            <Skeleton className="h-11 w-full rounded-lg" />
            <Skeleton className="h-11 w-full rounded-lg" />
          </Card>
        ))}
      </div>
    </>
  );
}
