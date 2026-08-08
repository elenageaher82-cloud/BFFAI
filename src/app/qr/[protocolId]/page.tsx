"use client";

import { use, useEffect } from "react";
import { useRouter } from "next/navigation";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { useAppStore } from "@/lib/store";
import { useAvatarStore } from "@/lib/avatarStore";

function QrEntryContent({ protocolId }: { protocolId: string }) {
  const router = useRouter();
  const currentUser = useAppStore((s) => s.currentUser());
  const program = useAppStore((s) => s.getProgram(protocolId));
  const startSession = useAppStore((s) => s.startSession);
  const speak = useAvatarStore((s) => s.speak);

  useEffect(() => {
    if (!currentUser) return;
    if (!program) {
      router.replace("/");
      return;
    }
    const session = startSession(currentUser.id, program.id);
    speak(`Loading the ${program.name} protocol. Let's get started.`, "neutral");
    router.replace(`/triage/${session.id}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.id, program?.id]);

  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 px-4 text-center">
      <span className="text-3xl">🌿</span>
      <p className="text-sm text-muted">
        {program ? `Loading ${program.name}…` : "Protocol not found — redirecting…"}
      </p>
    </div>
  );
}

export default function QrEntryPage({ params }: { params: Promise<{ protocolId: string }> }) {
  const { protocolId } = use(params);
  return (
    <RequireAuth roles={["patient"]}>
      <QrEntryContent protocolId={protocolId} />
    </RequireAuth>
  );
}
