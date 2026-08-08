"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { Card, CardBody } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Input";
import { UrgencyBadge } from "@/components/ui/Badge";
import { useAppStore } from "@/lib/store";

function MessagesContent() {
  const searchParams = useSearchParams();
  const currentUser = useAppStore((s) => s.currentUser());
  const sessions = useAppStore((s) => s.sessions);
  const notes = useAppStore((s) => s.notes);
  const addNote = useAppStore((s) => s.addNote);
  const users = useAppStore((s) => s.users);

  const visibleSessions = useMemo(() => {
    const base =
      currentUser?.role === "patient" ? sessions.filter((s) => s.patientId === currentUser.id) : sessions;
    return [...base].sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
  }, [sessions, currentUser]);

  const [activeId, setActiveId] = useState<string | null>(searchParams.get("session") ?? visibleSessions[0]?.id ?? null);
  const [draft, setDraft] = useState("");

  const activeSession = visibleSessions.find((s) => s.id === activeId) ?? visibleSessions[0];
  const thread = activeSession
    ? notes.filter((n) => n.sessionId === activeSession.id).sort((a, b) => (a.createdAt > b.createdAt ? 1 : -1))
    : [];

  function patientNameFor(patientId: string) {
    return users.find((u) => u.id === patientId)?.name ?? "Patient";
  }

  function send() {
    if (!activeSession || !currentUser || !draft.trim()) return;
    addNote({
      sessionId: activeSession.id,
      authorId: currentUser.id,
      authorName: currentUser.name,
      authorRole: currentUser.role,
      body: draft.trim(),
    });
    setDraft("");
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-2xl font-semibold text-forest-900">Collaboration feed</h1>
      <p className="mt-1 text-sm text-muted">
        A threaded channel to exchange notes and requests with your care team.
      </p>

      <div className="mt-6 grid gap-4 lg:grid-cols-[280px_1fr]">
        <div className="space-y-2">
          {visibleSessions.length === 0 && (
            <p className="text-sm text-muted">No sessions yet.</p>
          )}
          {visibleSessions.map((s) => {
            const count = notes.filter((n) => n.sessionId === s.id).length;
            return (
              <button
                key={s.id}
                onClick={() => setActiveId(s.id)}
                className={`w-full rounded-[var(--radius-md)] border px-4 py-3 text-left organic-transition ${
                  activeSession?.id === s.id
                    ? "border-forest-400 bg-forest-50"
                    : "border-forest-100 bg-white hover:bg-forest-50"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-sm font-medium text-forest-900">
                    {currentUser?.role === "patient" ? s.chiefComplaint ?? "Check-in" : patientNameFor(s.patientId)}
                  </p>
                  <UrgencyBadge urgency={s.urgency} />
                </div>
                <p className="mt-1 text-xs text-muted">
                  {count} message{count === 1 ? "" : "s"} · {new Date(s.updatedAt).toLocaleDateString()}
                </p>
              </button>
            );
          })}
        </div>

        <Card>
          <CardBody className="flex h-[520px] flex-col">
            {!activeSession ? (
              <div className="flex flex-1 items-center justify-center text-sm text-muted">
                Select a session to view its thread.
              </div>
            ) : (
              <>
                <div className="border-b border-forest-50 pb-3">
                  <p className="text-sm font-semibold text-forest-900">
                    {currentUser?.role === "patient"
                      ? "Your care team"
                      : patientNameFor(activeSession.patientId)}
                  </p>
                  <p className="text-xs text-muted">{activeSession.chiefComplaint ?? "Check-in"}</p>
                </div>

                <div className="flex-1 space-y-3 overflow-y-auto py-4 leaf-scroll">
                  {thread.length === 0 && (
                    <p className="text-center text-sm text-muted">No messages yet — start the conversation.</p>
                  )}
                  {thread.map((note) => {
                    const mine = note.authorId === currentUser?.id;
                    return (
                      <div key={note.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                        <div
                          className={`max-w-[75%] rounded-[var(--radius-md)] px-4 py-2.5 organic-transition ${
                            mine ? "bg-forest-600 text-white" : "bg-forest-50 text-forest-900"
                          }`}
                        >
                          {!mine && (
                            <p className="text-[11px] font-semibold uppercase tracking-wide opacity-70">
                              {note.authorName}
                            </p>
                          )}
                          <p className="text-sm">{note.body}</p>
                          <p className={`mt-1 text-[10px] ${mine ? "text-forest-100" : "text-muted"}`}>
                            {new Date(note.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="flex items-end gap-2 border-t border-forest-50 pt-3">
                  <Textarea
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    rows={1}
                    placeholder="Write a note or request…"
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        send();
                      }
                    }}
                  />
                  <Button onClick={send} disabled={!draft.trim()}>
                    Send
                  </Button>
                </div>
              </>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}

export default function MessagesPage() {
  return (
    <RequireAuth>
      <Suspense fallback={null}>
        <MessagesContent />
      </Suspense>
    </RequireAuth>
  );
}
