import { Card, Skeleton } from "@heroui/react";
import { AlertSettings } from "@web/app/owner/components/alert-settings";
import type { Colour } from "@web/lib/data";
import { getOnboarding, getOrderOptions, getOwnerProfile } from "@web/lib/data";
import type { Metadata } from "next";
import { Suspense } from "react";
import { MakerProfileCard } from "./components/maker-profile-card";
import { PickupCard } from "./components/pickup-card";
import { PricesCard } from "./components/prices-card";
import { PrinterCard } from "./components/printer-card";
import { ProfileHeader } from "./components/profile-header";
import { StockCard } from "./components/stock-card";

export const metadata: Metadata = { title: "Profile and stock" };

export default function ProfilePage() {
  return (
    <div className="mx-auto flex w-full max-w-[960px] flex-col gap-6">
      <Suspense fallback={<HeaderSkeleton />}>
        <Header />
      </Suspense>
      <Suspense fallback={<SectionsSkeleton />}>
        <ProfileSections />
      </Suspense>
    </div>
  );
}

async function Header() {
  const [profile, onboarding] = await Promise.all([
    getOwnerProfile(),
    getOnboarding(),
  ]);
  return (
    <ProfileHeader
      initialOn={profile.acceptingJobs}
      canGoLive={onboarding.canGoLive}
    />
  );
}

async function ProfileSections() {
  const [profile, options] = await Promise.all([
    getOwnerProfile(),
    getOrderOptions(),
  ]);

  // The full palette isn't exposed yet: offer the colours customers can order
  // plus any the Maker already stocks.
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
          postalCode={profile.postalCode}
          areas={options.areas}
        />
        <PrinterCard
          printers={profile.printers}
          printsDone={profile.printsDone}
        />
      </div>
      <MakerProfileCard profile={profile.profile} />
      <PricesCard prices={profile.prices} materials={options.materials} />
      <Card id="alerts" className="scroll-mt-6">
        <AlertSettings emailAlerts={profile.emailAlerts} />
      </Card>
    </>
  );
}

function HeaderSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex flex-wrap items-center justify-between gap-4"
    >
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <Skeleton className="h-8 w-56 rounded-lg" />
        <Skeleton className="h-5 w-96 max-w-full rounded-lg" />
      </div>
      <Skeleton className="h-6 w-52 rounded-lg" />
    </div>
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
