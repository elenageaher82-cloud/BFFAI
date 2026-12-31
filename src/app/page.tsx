"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { TrianaAvatar } from "@/components/avatar/TrianaAvatar";
import { QrTile } from "@/components/QrTile";
import { Button } from "@/components/ui/Button";
import { Card, CardBody } from "@/components/ui/Card";
import { useAppStore } from "@/lib/store";
import { useShallow } from "zustand/react/shallow";
import { useAvatarStore } from "@/lib/avatarStore";
import { useSpeechRecognition } from "@/lib/useSpeechRecognition";
import { assessUrgency, resolveNextNode } from "@/lib/triageFlow";

function GreetingContent() {
  const router = useRouter();
  const currentUser = useAppStore((s) => s.currentUser());
  const latestSession = useAppStore((s) =>
    currentUser ? s.latestSessionForPatient(currentUser.id) : undefined
  );
  const startSession = useAppStore((s) => s.startSession);
  const updateSession = useAppStore((s) => s.updateSession);
  const appendTranscript = useAppStore((s) => s.appendTranscript);
  const setClinicalField = useAppStore((s) => s.setClinicalField);
  const bumpUrgency = useAppStore((s) => s.bumpUrgency);
  const programs = useAppStore(useShallow((s) => s.programs.filter((p) => p.active)));

  const { setDock, speak, setListening } = useAvatarStore();
  const [stage, setStage] = useState<"intro" | "flow-choice">("intro");
  const [complaint, setComplaint] = useState("");

  const isRepeatVisitor = !!latestSession && latestSession.status === "completed";

  useEffect(() => {
    setDock("stage");
    return () => setDock("corner");
  }, [setDock]);

  useEffect(() => {
    if (!currentUser) return;
    const greeting = isRepeatVisitor
      ? `Welcome back, ${currentUser.name.split(" ")[0]}. It's good to see you again.`
      : `Hi ${currentUser.name.split(" ")[0]}, I'm Triana. I'll ask a few questions to understand how you're doing today.`;
    speak(greeting, "neutral");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.id]);

  const { listening, supported, start } = useSpeechRecognition((text) => setComplaint(text));

  useEffect(() => setListening(listening), [listening, setListening]);

  function beginFullFlow() {
    if (!currentUser) return;
    const session = startSession(currentUser.id, undefined);
    if (complaint.trim()) {
      appendTranscript(session.id, {
        speaker: "triana",
        text: "What's the main reason for your visit today?",
        nodeId: "start",
      });
      appendTranscript(session.id, { speaker: "patient", text: complaint.trim(), nodeId: "start" });
      setClinicalField(session.id, { key: "chiefComplaint", label: "Chief complaint", value: complaint.trim() });
      // Score the greeting answer like any other free-text answer, so urgent
      // language here reaches the priority screen instead of being skipped.
      const { scoreDelta } = assessUrgency(complaint.trim());
      if (scoreDelta) bumpUrgency(session.id, scoreDelta);
      updateSession(session.id, {
        chiefComplaint: complaint.trim(),
        currentNodeId: resolveNextNode({
          proposedNext: "symptom-onset",
          projectedScore: session.urgencyScore + scoreDelta,
          priorityAlreadyTriggered: false,
        }),
      });
    }
    router.push(`/triage/${session.id}`);
  }

  function confirmStable() {
    if (!currentUser || !latestSession) return;
    const session = startSession(currentUser.id, latestSession.protocolId);
    updateSession(session.id, {
      stableStatusConfirmed: true,
      chiefComplaint: "Follow-up: condition reported unchanged since last visit",
      currentNodeId: "clinical-detail",
      clinicalData: latestSession.clinicalData,
    });
    appendTranscript(session.id, {
      speaker: "triana",
      text: "Is your health status the same as last time, or has something changed?",
      nodeId: "stable-check",
    });
    appendTranscript(session.id, { speaker: "patient", text: "Unchanged / stable", nodeId: "stable-check" });
    speak("Great, I'll keep this brief since things are stable.", "neutral");
    router.push(`/triage/${session.id}`);
  }

  function declineStable() {
    setStage("flow-choice");
    speak("Understood — let's go through the full check-in together.", "neutral");
  }

  const firstName = currentUser?.name.split(" ")[0] ?? "";
  const showFullFlowCard = !isRepeatVisitor || stage === "flow-choice";

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:py-16">
      <TrianaAvatar variant="stage" className="max-w-[260px]" />

      <div className="mt-8 text-center">
        <h1 className="text-2xl font-semibold text-forest-900 sm:text-3xl">
          {isRepeatVisitor ? `Welcome back, ${firstName}` : `Hi ${firstName}, I'm Triana`}
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted">
          A calm, guided check-in to understand how you&apos;re feeling and route you to the
          right care — voice or text, whichever you prefer.
        </p>
      </div>

      {isRepeatVisitor && stage === "intro" && (
        <Card className="mx-auto mt-8 max-w-lg">
          <CardBody className="space-y-4 text-center">
            <p className="text-sm text-forest-900">
              Last time you were here for{" "}
              <span className="font-medium">
                &ldquo;{latestSession?.chiefComplaint ?? "a check-in"}&rdquo;
              </span>
              . Is your health status the same as last time, or has something changed?
            </p>
            <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
              <Button variant="secondary" onClick={confirmStable}>
                It&apos;s the same — I&apos;m stable
              </Button>
              <Button onClick={declineStable}>Something has changed</Button>
            </div>
            <p className="text-xs text-muted">
              Repeat visits only skip the full flow once Triana confirms your status is
              unchanged — otherwise every visit goes through the complete check-in.
            </p>
          </CardBody>
        </Card>
      )}

      {showFullFlowCard && (
        <Card className="mx-auto mt-8 max-w-lg">
          <CardBody className="space-y-4">
            <label className="block text-sm font-medium text-forest-800">
              What brings you in today? (optional — you can also answer in the next step)
            </label>
            <div className="flex items-center gap-2">
              <textarea
                value={complaint}
                onChange={(e) => setComplaint(e.target.value)}
                rows={2}
                placeholder="e.g. I've had a sore throat and mild fever since yesterday"
                className="w-full rounded-[var(--radius-md)] border border-forest-200 bg-white px-4 py-2.5 text-sm text-forest-900 placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-forest-400"
              />
              {supported && (
                <button
                  onClick={start}
                  title="Speak your answer"
                  className={`h-11 w-11 shrink-0 rounded-full border organic-transition ${
                    listening
                      ? "border-sun bg-amber-50 animate-priority-pulse"
                      : "border-forest-200 hover:bg-forest-50"
                  }`}
                >
                  🎙️
                </button>
              )}
            </div>
            <Button className="w-full" size="lg" onClick={beginFullFlow}>
              Begin check-in
            </Button>
          </CardBody>
        </Card>
      )}

      {programs.length > 0 && (
        <div className="mt-12">
          <h2 className="text-center text-sm font-semibold uppercase tracking-wide text-muted">
            Or scan a clinic QR code to load a specific protocol
          </h2>
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
            {programs.map((p) => (
              <QrTile key={p.id} program={p} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function GreetingPage() {
  return (
    <RequireAuth roles={["patient"]}>
      <GreetingContent />
    </RequireAuth>
  );
}
