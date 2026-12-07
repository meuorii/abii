
"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { WorkspaceUnavailable } from "@/components/subjects/workspace-controls";
import { workspaceClass } from "@/components/subjects/workspace-layout";

export default function SubjectsError({ reset }: { reset: () => void }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return <div className={workspaceClass}><WorkspaceUnavailable pending={pending} reset={() => startTransition(() => {
    router.refresh();
    reset();
  })} /></div>;
}
