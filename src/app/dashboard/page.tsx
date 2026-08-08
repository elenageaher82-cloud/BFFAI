"use client";

import Link from "next/link";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { Card, CardBody } from "@/components/ui/Card";
import { UrgencyBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { useAppStore } from "@/lib/store";
import { useShallow } from "zustand/react/shallow";
import type { UrgencyLevel } from "@/types";

const urgencyRank: Record<UrgencyLevel, number> = { priority: 0, elevated: 1, routine: 2 };

function DashboardContent() {
  const sessions = useAppStore(useShallow((s) => s.allActiveSessions()));
  const users = useAppStore((s) => s.users);

  const sorted = [...sessions].sort((a, b) => urgencyRank[a.urgency] - urgencyRank[b.urgency]);
  const priorityCount = sessions.filter((s) => s.urgency === "priority").length;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-forest-900">Patient sessions</h1>
          <p className="mt-1 text-sm text-muted">Sorted by urgency — priority cases surface first.</p>
        </div>
        {priorityCount > 0 && <UrgencyBadge urgency="priority" />}
      </div>

      <div className="mt-8 space-y-3">
        {sorted.length === 0 && (
          <Card>
            <CardBody className="text-center text-sm text-muted">No sessions yet.</CardBody>
          </Card>
        )}
        {sorted.map((s) => {
          const patient = users.find((u) => u.id === s.patientId);
          return (
            <Card key={s.id} className={s.urgency === "priority" ? "border-alert/50" : undefined}>
              <CardBody className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-forest-900">{patient?.name ?? "Unknown patient"}</p>
                  <p className="text-xs text-muted">{s.chiefComplaint ?? "Check-in in progress"}</p>
                  <p className="mt-0.5 text-[11px] text-muted">
                    Updated {new Date(s.updatedAt).toLocaleString()} · {s.status.replace("_", " ")}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <UrgencyBadge urgency={s.urgency} />
                  <Link href={`/handoff/${s.id}`}>
                    <Button size="sm" variant="secondary">
                      Report
                    </Button>
                  </Link>
                  <Link href={`/messages?session=${s.id}`}>
                    <Button size="sm" variant="outline">
                      Message
                    </Button>
                  </Link>
                </div>
              </CardBody>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <RequireAuth roles={["practitioner", "admin"]}>
      <DashboardContent />
    </RequireAuth>
  );
}
