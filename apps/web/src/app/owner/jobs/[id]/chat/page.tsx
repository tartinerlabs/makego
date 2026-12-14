import type { Metadata } from "next";
import { Suspense } from "react";
import { ChatSkeleton } from "./components/chat-skeleton";
import { JobChatView } from "./components/job-chat-view";

export const metadata: Metadata = { title: "Job chat" };

export default function JobChatPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<ChatSkeleton />}>
      <JobChatView params={params} />
    </Suspense>
  );
}
