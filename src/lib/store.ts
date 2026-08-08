import { create } from "zustand";
import { persist } from "zustand/middleware";
import type {
  Booking,
  ClinicalCaptureField,
  CollaborationNote,
  PathMarker,
  Role,
  TranscriptTurn,
  TreatmentProgram,
  TriageSession,
  UserProfile,
} from "@/types";
import { newId, nowIso } from "@/lib/id";
import {
  seedBookings,
  seedNotes,
  seedPrograms,
  seedSessions,
  seedUsers,
} from "@/lib/seed";

interface AppState {
  users: UserProfile[];
  currentUserId: string | null;
  sessions: TriageSession[];
  programs: TreatmentProgram[];
  notes: CollaborationNote[];
  bookings: Booking[];

  // auth
  login: (email: string) => UserProfile | null;
  logout: () => void;
  registerPatient: (name: string, email: string, dateOfBirth?: string) => UserProfile;
  currentUser: () => UserProfile | null;

  // sessions
  startSession: (patientId: string, protocolId?: string) => TriageSession;
  getSession: (id: string) => TriageSession | undefined;
  appendTranscript: (sessionId: string, turn: Omit<TranscriptTurn, "id" | "timestamp">) => void;
  appendPathMarker: (sessionId: string, marker: Omit<PathMarker, "timestamp">) => void;
  setClinicalField: (sessionId: string, field: ClinicalCaptureField) => void;
  updateSession: (sessionId: string, patch: Partial<TriageSession>) => void;
  bumpUrgency: (sessionId: string, delta: number) => void;
  completeSession: (sessionId: string) => void;
  sessionsForPatient: (patientId: string) => TriageSession[];
  latestSessionForPatient: (patientId: string) => TriageSession | undefined;
  allActiveSessions: () => TriageSession[];

  // clinical editing (post-submission)
  updateClinicalData: (sessionId: string, fields: ClinicalCaptureField[]) => void;

  // programs
  addProgram: (program: Omit<TreatmentProgram, "id" | "createdAt">) => TreatmentProgram;
  toggleProgram: (id: string) => void;
  getProgram: (id: string) => TreatmentProgram | undefined;

  // collaboration
  addNote: (note: Omit<CollaborationNote, "id" | "createdAt">) => CollaborationNote;
  notesForSession: (sessionId: string) => CollaborationNote[];

  // bookings
  addBooking: (booking: Omit<Booking, "id" | "createdAt">) => Booking;
  bookingsForPatient: (patientId: string) => Booking[];
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      users: seedUsers,
      currentUserId: null,
      sessions: seedSessions,
      programs: seedPrograms,
      notes: seedNotes,
      bookings: seedBookings,

      login: (email) => {
        const user = get().users.find(
          (u) => u.email.toLowerCase() === email.trim().toLowerCase()
        );
        if (user) set({ currentUserId: user.id });
        return user ?? null;
      },
      logout: () => set({ currentUserId: null }),
      registerPatient: (name, email, dateOfBirth) => {
        const user: UserProfile = {
          id: newId("user"),
          name,
          email,
          role: "patient",
          dateOfBirth,
          createdAt: nowIso(),
          historyLog: [{ id: newId("hist"), timestamp: nowIso(), label: "Account created" }],
        };
        set((s) => ({ users: [...s.users, user], currentUserId: user.id }));
        return user;
      },
      currentUser: () => {
        const { users, currentUserId } = get();
        return users.find((u) => u.id === currentUserId) ?? null;
      },

      startSession: (patientId, protocolId) => {
        const session: TriageSession = {
          id: newId("session"),
          patientId,
          status: "in_progress",
          urgency: "routine",
          urgencyScore: 0,
          startedAt: nowIso(),
          updatedAt: nowIso(),
          currentNodeId: "start",
          protocolId,
          transcript: [],
          pathMarkers: [],
          clinicalData: [],
        };
        set((s) => ({ sessions: [...s.sessions, session] }));
        return session;
      },
      getSession: (id) => get().sessions.find((s) => s.id === id),
      appendTranscript: (sessionId, turn) =>
        set((s) => ({
          sessions: s.sessions.map((sess) =>
            sess.id === sessionId
              ? {
                  ...sess,
                  updatedAt: nowIso(),
                  transcript: [
                    ...sess.transcript,
                    { ...turn, id: newId("turn"), timestamp: nowIso() },
                  ],
                }
              : sess
          ),
        })),
      appendPathMarker: (sessionId, marker) =>
        set((s) => ({
          sessions: s.sessions.map((sess) =>
            sess.id === sessionId
              ? {
                  ...sess,
                  pathMarkers: [...sess.pathMarkers, { ...marker, timestamp: nowIso() }],
                }
              : sess
          ),
        })),
      setClinicalField: (sessionId, field) =>
        set((s) => ({
          sessions: s.sessions.map((sess) => {
            if (sess.id !== sessionId) return sess;
            const existingIdx = sess.clinicalData.findIndex((f) => f.key === field.key);
            const clinicalData = [...sess.clinicalData];
            if (existingIdx >= 0) clinicalData[existingIdx] = field;
            else clinicalData.push(field);
            return { ...sess, clinicalData, updatedAt: nowIso() };
          }),
        })),
      updateSession: (sessionId, patch) =>
        set((s) => ({
          sessions: s.sessions.map((sess) =>
            sess.id === sessionId ? { ...sess, ...patch, updatedAt: nowIso() } : sess
          ),
        })),
      bumpUrgency: (sessionId, delta) => {
        set((s) => ({
          sessions: s.sessions.map((sess) => {
            if (sess.id !== sessionId) return sess;
            const urgencyScore = Math.max(0, sess.urgencyScore + delta);
            const urgency =
              urgencyScore >= 50 ? "priority" : urgencyScore >= 20 ? "elevated" : "routine";
            return { ...sess, urgencyScore, urgency, updatedAt: nowIso() };
          }),
        }));
      },
      completeSession: (sessionId) =>
        set((s) => ({
          sessions: s.sessions.map((sess) =>
            sess.id === sessionId
              ? { ...sess, status: "completed", completedAt: nowIso(), updatedAt: nowIso() }
              : sess
          ),
        })),
      sessionsForPatient: (patientId) =>
        get()
          .sessions.filter((s) => s.patientId === patientId)
          .sort((a, b) => (a.startedAt < b.startedAt ? 1 : -1)),
      latestSessionForPatient: (patientId) =>
        get().sessionsForPatient(patientId)[0],
      allActiveSessions: () =>
        get()
          .sessions.filter((s) => s.status !== "booked")
          .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1)),

      updateClinicalData: (sessionId, fields) =>
        set((s) => ({
          sessions: s.sessions.map((sess) =>
            sess.id === sessionId
              ? { ...sess, clinicalData: fields, updatedAt: nowIso() }
              : sess
          ),
        })),

      addProgram: (program) => {
        const newProgram: TreatmentProgram = {
          ...program,
          id: newId("prog"),
          createdAt: nowIso(),
        };
        set((s) => ({ programs: [...s.programs, newProgram] }));
        return newProgram;
      },
      toggleProgram: (id) =>
        set((s) => ({
          programs: s.programs.map((p) => (p.id === id ? { ...p, active: !p.active } : p)),
        })),
      getProgram: (id) => get().programs.find((p) => p.id === id),

      addNote: (note) => {
        const newNote: CollaborationNote = { ...note, id: newId("note"), createdAt: nowIso() };
        set((s) => ({ notes: [...s.notes, newNote] }));
        return newNote;
      },
      notesForSession: (sessionId) =>
        get()
          .notes.filter((n) => n.sessionId === sessionId)
          .sort((a, b) => (a.createdAt > b.createdAt ? 1 : -1)),

      addBooking: (booking) => {
        const newBooking: Booking = { ...booking, id: newId("booking"), createdAt: nowIso() };
        set((s) => ({ bookings: [...s.bookings, newBooking] }));
        return newBooking;
      },
      bookingsForPatient: (patientId) =>
        get()
          .bookings.filter((b) => b.patientId === patientId)
          .sort((a, b) => (a.start < b.start ? -1 : 1)),
    }),
    {
      name: "triana-store",
      version: 1,
      skipHydration: true,
    }
  )
);

export function roleLabel(role: Role): string {
  switch (role) {
    case "patient":
      return "Patient";
    case "practitioner":
      return "Practitioner";
    case "admin":
      return "Admin";
  }
}
