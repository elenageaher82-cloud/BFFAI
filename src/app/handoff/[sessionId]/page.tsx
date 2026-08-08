"use client";

import { use, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { Card, CardBody, CardTitle } from "@/components/ui/Card";
import { UrgencyBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { useAppStore } from "@/lib/store";

function HandoffContent({ sessionId }: { sessionId: string }) {
  const router = useRouter();
  const currentUser = useAppStore((s) => s.currentUser());
  const session = useAppStore((s) => s.getSession(sessionId));
  const patient = useAppStore((s) => s.users.find((u) => u.id === session?.patientId));

  useEffect(() => {
    if (session && currentUser?.role === "patient" && session.patientId !== currentUser.id) {
      router.replace("/history");
    }
  }, [session, currentUser, router]);

  if (!session || !patient) {
    return <div className="p-10 text-center text-sm text-muted">Session not found.</div>;
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 print:py-4">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Practitioner handoff report</p>
          <h1 className="mt-1 text-2xl font-semibold text-forest-900">{patient.name}</h1>
          <p className="text-sm text-muted">
            DOB {patient.dateOfBirth ?? "—"} · Session {new Date(session.startedAt).toLocaleString()}
          </p>
        </div>
        <UrgencyBadge urgency={session.urgency} />
      </div>

      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        <Card>
          <CardBody>
            <CardTitle>Chief complaint</CardTitle>
            <p className="mt-2 text-sm text-forest-900">{session.chiefComplaint ?? "—"}</p>
            {session.stableStatusConfirmed && (
              <p className="mt-2 text-xs text-forest-600">
                Repeat visit — patient confirmed condition unchanged since last session.
              </p>
            )}
          </CardBody>
        </Card>
        <Card>
          <CardBody>
            <CardTitle>Session status</CardTitle>
            <dl className="mt-2 space-y-1 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted">Status</dt>
                <dd className="text-forest-900">{session.status.replace("_", " ")}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Urgency score</dt>
                <dd className="text-forest-900">{session.urgencyScore}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Completed</dt>
                <dd className="text-forest-900">
                  {session.completedAt ? new Date(session.completedAt).toLocaleString() : "In progress"}
                </dd>
              </div>
            </dl>
          </CardBody>
        </Card>
      </div>

      <Card className="mt-5">
        <CardBody>
          <CardTitle>Structured clinical data</CardTitle>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-sm">
              <tbody>
                {session.clinicalData.map((f) => (
                  <tr key={f.key} className="border-b border-forest-50 last:border-0">
                    <td className="py-2 pr-4 font-medium text-forest-700">{f.label}</td>
                    <td className="py-2 text-forest-900">{f.value}</td>
                  </tr>
                ))}
                {session.clinicalData.length === 0 && (
                  <tr>
                    <td className="py-2 text-muted">No structured data captured.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardBody>
      </Card>

      <Card className="mt-5">
        <CardBody>
          <CardTitle>AI path markers</CardTitle>
          <ol className="mt-3 space-y-3 border-l-2 border-forest-100 pl-4">
            {session.pathMarkers.map((m, i) => (
              <li key={i} className="relative">
                <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full bg-forest-500" />
                <p className="text-sm font-medium text-forest-900">{m.nodeLabel}</p>
                {m.answer && <p className="text-xs text-muted">Answer: {m.answer}</p>}
                <p className="text-[11px] text-muted">{new Date(m.timestamp).toLocaleTimeString()}</p>
              </li>
            ))}
          </ol>
        </CardBody>
      </Card>

      <Card className="mt-5">
        <CardBody>
          <CardTitle>Full transcript</CardTitle>
          <div className="mt-3 max-h-80 space-y-2 overflow-y-auto leaf-scroll">
            {session.transcript.map((turn) => (
              <p key={turn.id} className="text-sm">
                <span className="font-medium text-forest-700">
                  {turn.speaker === "triana" ? "Triana: " : `${patient.name.split(" ")[0]}: `}
                </span>
                <span className="text-forest-900">{turn.text}</span>
              </p>
            ))}
          </div>
        </CardBody>
      </Card>

      <div className="mt-6 flex flex-wrap gap-3 print:hidden">
        <Link href={`/messages?session=${session.id}`}>
          <Button variant="secondary">Open collaboration thread</Button>
        </Link>
        <Button variant="outline" onClick={() => window.print()}>
          Print / export
        </Button>
      </div>
    </div>
  );
}

export default function HandoffPage({ params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = use(params);
  return (
    <RequireAuth>
      <HandoffContent sessionId={sessionId} />
    </RequireAuth>
  );
}
