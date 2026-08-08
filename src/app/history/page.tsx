"use client";

import { useState } from "react";
import Link from "next/link";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { Card, CardBody, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Label } from "@/components/ui/Input";
import { UrgencyBadge } from "@/components/ui/Badge";
import { useAppStore } from "@/lib/store";
import { useShallow } from "zustand/react/shallow";
import type { ClinicalCaptureField, TriageSession } from "@/types";

function SessionEditor({ session }: { session: TriageSession }) {
  const updateClinicalData = useAppStore((s) => s.updateClinicalData);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<ClinicalCaptureField[]>(session.clinicalData);
  const [showTranscript, setShowTranscript] = useState(false);

  function save() {
    updateClinicalData(session.id, draft);
    setEditing(false);
  }

  function cancel() {
    setDraft(session.clinicalData);
    setEditing(false);
  }

  return (
    <Card>
      <CardBody className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <CardTitle>{session.chiefComplaint ?? "Check-in"}</CardTitle>
            <p className="text-xs text-muted">
              {new Date(session.startedAt).toLocaleString()} · {session.status.replace("_", " ")}
            </p>
          </div>
          <UrgencyBadge urgency={session.urgency} />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {(editing ? draft : session.clinicalData).map((field, idx) => (
            <div key={field.key}>
              <Label>{field.label}</Label>
              {editing ? (
                <Input
                  value={draft[idx]?.value ?? ""}
                  onChange={(e) =>
                    setDraft((d) => d.map((f, i) => (i === idx ? { ...f, value: e.target.value } : f)))
                  }
                />
              ) : (
                <p className="rounded-[var(--radius-md)] bg-forest-50 px-3 py-2 text-sm text-forest-900">
                  {field.value || "—"}
                </p>
              )}
            </div>
          ))}
          {session.clinicalData.length === 0 && (
            <p className="text-sm text-muted">No structured data captured for this session.</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {editing ? (
            <>
              <Button size="sm" onClick={save}>
                Save changes
              </Button>
              <Button size="sm" variant="secondary" onClick={cancel}>
                Cancel
              </Button>
            </>
          ) : (
            <Button size="sm" variant="secondary" onClick={() => setEditing(true)}>
              Edit
            </Button>
          )}
          <Button size="sm" variant="ghost" onClick={() => setShowTranscript((v) => !v)}>
            {showTranscript ? "Hide" : "View"} transcript
          </Button>
          <Link href={`/handoff/${session.id}`}>
            <Button size="sm" variant="outline">
              Practitioner report
            </Button>
          </Link>
        </div>

        {showTranscript && (
          <div className="max-h-64 space-y-2 overflow-y-auto rounded-[var(--radius-md)] bg-forest-50/60 p-4 leaf-scroll">
            {session.transcript.map((turn) => (
              <div key={turn.id} className={turn.speaker === "triana" ? "text-forest-800" : "text-forest-950 pl-4"}>
                <span className="text-xs font-semibold uppercase tracking-wide text-muted">
                  {turn.speaker === "triana" ? "Triana" : "You"}
                </span>
                <p className="text-sm">{turn.text}</p>
              </div>
            ))}
          </div>
        )}
      </CardBody>
    </Card>
  );
}

function HistoryContent() {
  const currentUser = useAppStore((s) => s.currentUser());
  const sessions = useAppStore(
    useShallow((s) => (currentUser ? s.sessionsForPatient(currentUser.id) : []))
  );

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-2xl font-semibold text-forest-900">My history</h1>
      <p className="mt-1 text-sm text-muted">
        Every check-in you&apos;ve completed with Triana. You can review and edit the details
        Triana captured at any time.
      </p>

      <div className="mt-8 space-y-5">
        {sessions.length === 0 && (
          <Card>
            <CardBody className="text-center text-sm text-muted">
              No check-ins yet — start one from the Greeting page.
            </CardBody>
          </Card>
        )}
        {sessions.map((s) => (
          <SessionEditor key={s.id} session={s} />
        ))}
      </div>
    </div>
  );
}

export default function HistoryPage() {
  return (
    <RequireAuth roles={["patient"]}>
      <HistoryContent />
    </RequireAuth>
  );
}
