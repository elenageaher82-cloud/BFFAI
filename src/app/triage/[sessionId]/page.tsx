"use client";

import { use, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { TrianaAvatar } from "@/components/avatar/TrianaAvatar";
import { Button } from "@/components/ui/Button";
import { Card, CardBody } from "@/components/ui/Card";
import { UrgencyBadge } from "@/components/ui/Badge";
import { useAppStore } from "@/lib/store";
import { useAvatarStore } from "@/lib/avatarStore";
import { useSpeechRecognition } from "@/lib/useSpeechRecognition";
import { EmergencyHelp } from "@/components/EmergencyHelp";
import {
  assessUrgency,
  defaultFlow,
  mentionsSelfHarm,
  PRIORITY_NODE_ID,
  resolveNextNode,
} from "@/lib/triageFlow";
import type { FlowNode } from "@/types";

function FlowContent({ sessionId }: { sessionId: string }) {
  const router = useRouter();
  const session = useAppStore((s) => s.getSession(sessionId));
  const updateSession = useAppStore((s) => s.updateSession);
  const appendTranscript = useAppStore((s) => s.appendTranscript);
  const appendPathMarker = useAppStore((s) => s.appendPathMarker);
  const setClinicalField = useAppStore((s) => s.setClinicalField);
  const bumpUrgency = useAppStore((s) => s.bumpUrgency);
  const completeSession = useAppStore((s) => s.completeSession);

  const { speak, setExpression, setListening } = useAvatarStore();
  const [freeText, setFreeText] = useState("");
  const spokenNodeId = useRef<string | null>(null);

  const node: FlowNode | undefined = session ? defaultFlow[session.currentNodeId] : undefined;
  const priorityAlreadyTriggered =
    session?.pathMarkers.some((m) => m.nodeId === PRIORITY_NODE_ID) ?? false;
  const showCrisis =
    session?.transcript.some((t) => t.speaker === "patient" && mentionsSelfHarm(t.text)) ?? false;
  const showEmergencyReminder = priorityAlreadyTriggered || showCrisis;

  const { listening, supported, start } = useSpeechRecognition((text) => setFreeText(text));
  useEffect(() => setListening(listening), [listening, setListening]);

  useEffect(() => {
    if (!node || !session || spokenNodeId.current === node.id) return;
    spokenNodeId.current = node.id;
    const expression =
      node.kind === "priority-trigger"
        ? "priority"
        : session.urgency === "elevated"
        ? "concerned"
        : "neutral";
    setExpression(expression);
    speak(node.prompt, expression);
    appendTranscript(session.id, { speaker: "triana", text: node.prompt, nodeId: node.id });

    // The priority screen waits for the patient to continue: it carries
    // emergency guidance that an auto-advance would hide before it's read.
    if (node.kind === "priority-trigger") {
      appendPathMarker(session.id, { nodeId: node.id, nodeLabel: "Priority flow triggered" });
    }
    if (node.kind === "end") {
      completeSession(session.id);
      appendPathMarker(session.id, { nodeId: node.id, nodeLabel: "Check-in complete" });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [node?.id, session?.id]);

  function advanceTo(nextId: string) {
    if (!session) return;
    updateSession(session.id, { currentNodeId: nextId });
  }

  function handleFreeTextSubmit() {
    if (!session || !node || !freeText.trim()) return;
    const text = freeText.trim();
    appendTranscript(session.id, { speaker: "patient", text, nodeId: node.id });
    if (node.captureKey) {
      setClinicalField(session.id, { key: node.captureKey, label: node.prompt, value: text });
    }
    appendPathMarker(session.id, { nodeId: node.id, nodeLabel: node.prompt, answer: text });

    const assessment = assessUrgency(text);
    if (assessment.scoreDelta) bumpUrgency(session.id, assessment.scoreDelta);

    const nextId = resolveNextNode({
      proposedNext: node.next ?? "summary",
      projectedScore: session.urgencyScore + assessment.scoreDelta,
      priorityAlreadyTriggered,
    });

    setFreeText("");
    advanceTo(nextId);
  }

  function handleOption(option: NonNullable<FlowNode["options"]>[number]) {
    if (!session || !node) return;
    appendTranscript(session.id, { speaker: "patient", text: option.label, nodeId: node.id });
    if (node.captureKey) {
      setClinicalField(session.id, { key: node.captureKey, label: node.prompt, value: option.label });
    }
    if (option.urgencyWeight) bumpUrgency(session.id, option.urgencyWeight);
    appendPathMarker(session.id, {
      nodeId: node.id,
      nodeLabel: node.prompt,
      answer: option.label,
      urgencyDelta: option.urgencyWeight,
    });

    const nextId = resolveNextNode({
      proposedNext: option.next,
      projectedScore: session.urgencyScore + (option.urgencyWeight ?? 0),
      priorityAlreadyTriggered,
    });
    advanceTo(nextId);
  }

  if (!session) {
    return <div className="p-10 text-center text-sm text-muted">Session not found.</div>;
  }

  if (node?.kind === "end") {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <TrianaAvatar variant="stage" className="max-w-[200px]" />
        <h1 className="mt-6 text-2xl font-semibold text-forest-900">Check-in complete</h1>
        <p className="mt-2 text-sm text-muted">{node.prompt}</p>
        {showEmergencyReminder && (
          <div className="mt-6 text-left">
            <EmergencyHelp showCrisis={showCrisis} compact />
          </div>
        )}
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Button onClick={() => router.push(`/handoff/${session.id}`)}>View summary report</Button>
          <Button variant="secondary" onClick={() => router.push("/booking")}>
            Book a follow-up
          </Button>
        </div>
        <Button variant="ghost" className="mt-3" onClick={() => router.push("/history")}>
          Go to my history
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-16 w-16">
            <TrianaAvatar variant="corner" />
          </div>
          <div>
            <p className="text-sm font-semibold text-forest-900">Triana</p>
            <p className="text-xs text-muted">Adaptive check-in in progress</p>
          </div>
        </div>
        <UrgencyBadge urgency={session.urgency} />
      </div>

      {showEmergencyReminder && node?.kind !== "priority-trigger" && (
        <div className="mb-4">
          <EmergencyHelp showCrisis={showCrisis} compact />
        </div>
      )}

      {node?.kind === "priority-trigger" ? (
        <Card className="border-alert/40">
          <CardBody className="space-y-4 text-center">
            <p className="text-lg font-semibold text-alert">⚠ This could be serious</p>
            <p className="text-sm text-forest-900">{node.prompt}</p>
            <EmergencyHelp showCrisis={showCrisis} />
            <Button variant="ghost" onClick={() => advanceTo(node.next!)}>
              Continue my check-in
            </Button>
          </CardBody>
        </Card>
      ) : (
        node && (
          <Card>
            <CardBody className="space-y-5">
              <p className="text-lg font-medium text-forest-900">{node.prompt}</p>

              {node.options ? (
                <div className="grid gap-2">
                  {node.options.map((opt) => (
                    <button
                      key={opt.label}
                      onClick={() => handleOption(opt)}
                      className="rounded-[var(--radius-md)] border border-forest-200 bg-white px-4 py-3 text-left text-sm text-forest-900 organic-transition hover:border-forest-400 hover:bg-forest-50"
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <textarea
                      value={freeText}
                      onChange={(e) => setFreeText(e.target.value)}
                      rows={3}
                      placeholder="Type your answer…"
                      className="w-full rounded-[var(--radius-md)] border border-forest-200 bg-white px-4 py-2.5 text-sm text-forest-900 placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-forest-400"
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          handleFreeTextSubmit();
                        }
                      }}
                    />
                    {supported && (
                      <button
                        onClick={start}
                        title="Speak your answer"
                        className={`h-11 w-11 shrink-0 rounded-full border organic-transition ${
                          listening ? "border-sun bg-amber-50 animate-priority-pulse" : "border-forest-200 hover:bg-forest-50"
                        }`}
                      >
                        🎙️
                      </button>
                    )}
                  </div>
                  <Button className="w-full" onClick={handleFreeTextSubmit} disabled={!freeText.trim()}>
                    Continue
                  </Button>
                </div>
              )}
            </CardBody>
          </Card>
        )
      )}

      <div className="mt-6 flex flex-wrap gap-1.5">
        {session.pathMarkers.map((m, i) => (
          <span key={i} className="rounded-full bg-forest-50 px-2.5 py-1 text-[11px] text-forest-600">
            {m.nodeLabel}
          </span>
        ))}
      </div>
    </div>
  );
}

export default function TriagePage({ params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = use(params);
  return (
    <RequireAuth roles={["patient"]}>
      <FlowContent sessionId={sessionId} />
    </RequireAuth>
  );
}
