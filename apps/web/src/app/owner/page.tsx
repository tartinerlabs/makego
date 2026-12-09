import type { Metadata } from "next";
import { Suspense } from "react";
import { getMyOwnerProfile, listJobBoard } from "@/lib/data";
import { type BoardJob, JobBoard } from "./_components/job-board";
import { JobBoardSkeleton } from "./_components/job-board-skeleton";

export const metadata: Metadata = { title: "Job board" };

export default function JobBoardPage() {
  return (
    <Suspense fallback={<JobBoardSkeleton />}>
      <JobBoardData />
    </Suspense>
  );
}

/** "12 min", "2 h", "3 d" since the job was posted. */
function postedAgo(iso: string, now: number) {
  const minutes = Math.max(0, Math.round((now - Date.parse(iso)) / 60_000));
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h`;
  return `${Math.floor(hours / 24)} d`;
}

async function JobBoardData() {
  const [jobs, profile] = await Promise.all([
    listJobBoard(),
    getMyOwnerProfile(),
  ]);
  const now = Date.now();
  const boardJobs: BoardJob[] = jobs.map((job) => ({
    ...job,
    postedAgo: postedAgo(job.createdAt, now),
  }));

  return (
    <JobBoard
      jobs={boardJobs}
      area={profile.area}
      acceptingJobs={profile.acceptingJobs}
    />
  );
}
