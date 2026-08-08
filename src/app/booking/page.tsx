"use client";

import { useMemo, useState } from "react";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { Card, CardBody, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Label } from "@/components/ui/Input";
import { useAppStore } from "@/lib/store";
import { useShallow } from "zustand/react/shallow";
import { generateUpcomingSlots } from "@/lib/calendar";

function BookingContent() {
  const currentUser = useAppStore((s) => s.currentUser());
  const bookings = useAppStore(
    useShallow((s) => (currentUser ? s.bookingsForPatient(currentUser.id) : []))
  );
  const addBooking = useAppStore((s) => s.addBooking);
  const practitioners = useAppStore(useShallow((s) => s.users.filter((u) => u.role === "practitioner")));

  const [practitioner, setPractitioner] = useState(practitioners[0]?.name ?? "Any available practitioner");
  const [reason, setReason] = useState("");
  const [selected, setSelected] = useState<{ start: Date; end: Date } | null>(null);
  const [confirmed, setConfirmed] = useState(false);

  const days = useMemo(() => generateUpcomingSlots(5), []);
  const [activeDay, setActiveDay] = useState(0);

  function confirmBooking() {
    if (!currentUser || !selected) return;
    addBooking({
      patientId: currentUser.id,
      practitionerName: practitioner,
      reason: reason || "General consultation",
      start: selected.start.toISOString(),
      end: selected.end.toISOString(),
    });
    setConfirmed(true);
    setSelected(null);
    setReason("");
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-2xl font-semibold text-forest-900">Book an appointment</h1>
      <p className="mt-1 text-sm text-muted">Pick a time that works for you — synced directly to the clinic schedule.</p>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <Card>
          <CardBody className="space-y-5">
            <div className="flex gap-2 overflow-x-auto pb-1">
              {days.map((d, i) => (
                <button
                  key={i}
                  onClick={() => setActiveDay(i)}
                  className={`shrink-0 rounded-[var(--radius-md)] px-4 py-2 text-sm organic-transition ${
                    activeDay === i ? "bg-forest-600 text-white" : "bg-forest-50 text-forest-800 hover:bg-forest-100"
                  }`}
                >
                  {d.date.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {days[activeDay].slots.map((slot, i) => {
                const isSelected = selected?.start.getTime() === slot.start.getTime();
                const taken = bookings.some((b) => new Date(b.start).getTime() === slot.start.getTime());
                return (
                  <button
                    key={i}
                    disabled={taken}
                    onClick={() => setSelected(slot)}
                    className={`rounded-[var(--radius-md)] border px-2 py-2 text-xs font-medium organic-transition ${
                      taken
                        ? "cursor-not-allowed border-gray-100 bg-gray-50 text-gray-300"
                        : isSelected
                        ? "border-forest-600 bg-forest-600 text-white"
                        : "border-forest-200 bg-white text-forest-800 hover:bg-forest-50"
                    }`}
                  >
                    {slot.start.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}
                  </button>
                );
              })}
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="space-y-4">
            <CardTitle>Details</CardTitle>
            <div>
              <Label>Practitioner</Label>
              <select
                value={practitioner}
                onChange={(e) => setPractitioner(e.target.value)}
                className="w-full rounded-[var(--radius-md)] border border-forest-200 bg-white px-4 py-2.5 text-sm text-forest-900 focus:outline-none focus:ring-2 focus:ring-forest-400"
              >
                {practitioners.map((p) => (
                  <option key={p.id} value={p.name}>
                    {p.name}
                  </option>
                ))}
                <option>Any available practitioner</option>
              </select>
            </div>
            <div>
              <Label>Reason for visit</Label>
              <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Follow-up consultation" />
            </div>
            <div className="rounded-[var(--radius-md)] bg-forest-50 px-4 py-3 text-sm text-forest-800">
              {selected
                ? `Selected: ${selected.start.toLocaleDateString(undefined, {
                    weekday: "long",
                    month: "long",
                    day: "numeric",
                  })} at ${selected.start.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}`
                : "Select a time slot to continue"}
            </div>
            <Button className="w-full" disabled={!selected} onClick={confirmBooking}>
              Confirm booking
            </Button>
            {confirmed && (
              <p className="text-center text-sm text-forest-700">✓ Booking confirmed — see it below.</p>
            )}
          </CardBody>
        </Card>
      </div>

      <div className="mt-10">
        <h2 className="text-lg font-semibold text-forest-900">Upcoming appointments</h2>
        <div className="mt-3 space-y-2">
          {bookings.length === 0 && <p className="text-sm text-muted">No upcoming appointments.</p>}
          {bookings.map((b) => (
            <Card key={b.id}>
              <CardBody className="flex flex-wrap items-center justify-between gap-2 py-4">
                <div>
                  <p className="text-sm font-medium text-forest-900">{b.reason}</p>
                  <p className="text-xs text-muted">with {b.practitionerName}</p>
                </div>
                <p className="text-sm text-forest-700">
                  {new Date(b.start).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })} ·{" "}
                  {new Date(b.start).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}
                </p>
              </CardBody>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function BookingPage() {
  return (
    <RequireAuth roles={["patient"]}>
      <BookingContent />
    </RequireAuth>
  );
}
