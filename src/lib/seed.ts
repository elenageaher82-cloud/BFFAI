import type {
  Booking,
  CollaborationNote,
  TreatmentProgram,
  TriageSession,
  UserProfile,
} from "@/types";
import { newId, nowIso } from "@/lib/id";

const t0 = new Date(Date.now() - 1000 * 60 * 60 * 24 * 3).toISOString();

export const seedUsers: UserProfile[] = [
  {
    id: "user_patient_demo",
    name: "Jordan Rivers",
    email: "jordan.rivers@example.com",
    role: "patient",
    dateOfBirth: "1990-04-12",
    createdAt: t0,
    historyLog: [
      { id: newId("hist"), timestamp: t0, label: "Account created" },
    ],
  },
  {
    id: "user_practitioner_demo",
    name: "Dr. Maya Chen",
    email: "maya.chen@clinic.example",
    role: "practitioner",
    createdAt: t0,
    historyLog: [{ id: newId("hist"), timestamp: t0, label: "Account created" }],
  },
  {
    id: "user_admin_demo",
    name: "Sam Okafor",
    email: "sam.okafor@clinic.example",
    role: "admin",
    createdAt: t0,
    historyLog: [{ id: newId("hist"), timestamp: t0, label: "Account created" }],
  },
];

export const seedPrograms: TreatmentProgram[] = [
  {
    id: "prog_general",
    name: "General Triage",
    description: "Default adaptive intake flow for any presenting concern.",
    entryNodeId: "start",
    color: "#2E8B4A",
    createdBy: "user_admin_demo",
    createdAt: t0,
    active: true,
  },
  {
    id: "prog_postop",
    name: "Post-Operative Check-in",
    description: "Follow-up protocol for patients recovering from a recent procedure.",
    entryNodeId: "start",
    color: "#328246",
    createdBy: "user_admin_demo",
    createdAt: t0,
    active: true,
  },
  {
    id: "prog_mentalhealth",
    name: "Mental Health Check-in",
    description: "Gentle, supportive intake flow for mental wellbeing concerns.",
    entryNodeId: "start",
    color: "#57A668",
    createdBy: "user_admin_demo",
    createdAt: t0,
    active: true,
  },
];

export const seedSessions: TriageSession[] = [
  {
    id: "session_demo_completed",
    patientId: "user_patient_demo",
    status: "completed",
    urgency: "routine",
    urgencyScore: 8,
    startedAt: t0,
    updatedAt: t0,
    completedAt: t0,
    protocolId: "prog_general",
    chiefComplaint: "Recurring mild headaches over the past week",
    currentNodeId: "summary",
    transcript: [
      {
        id: newId("turn"),
        timestamp: t0,
        speaker: "triana",
        text: "What's the main reason for your visit today?",
        nodeId: "start",
      },
      {
        id: newId("turn"),
        timestamp: t0,
        speaker: "patient",
        text: "Recurring mild headaches over the past week",
        nodeId: "start",
      },
    ],
    pathMarkers: [
      { nodeId: "start", nodeLabel: "Chief complaint", timestamp: t0 },
    ],
    clinicalData: [
      { key: "chiefComplaint", label: "Chief complaint", value: "Recurring mild headaches over the past week" },
      { key: "onset", label: "Onset", value: "A few days ago" },
      { key: "severity", label: "Severity", value: "1-3 — mild" },
    ],
  },
];

export const seedNotes: CollaborationNote[] = [
  {
    id: newId("note"),
    sessionId: "session_demo_completed",
    authorId: "user_practitioner_demo",
    authorName: "Dr. Maya Chen",
    authorRole: "practitioner",
    body: "Reviewed your intake — mild tension headaches are common. Let's discuss hydration and screen time at your next check-in. Let me know if severity increases.",
    createdAt: t0,
  },
];

export const seedBookings: Booking[] = [];

export function freshTriageSessionSeed(overrides: Partial<TriageSession>): TriageSession {
  return {
    id: newId("session"),
    patientId: "",
    status: "in_progress",
    urgency: "routine",
    urgencyScore: 0,
    startedAt: nowIso(),
    updatedAt: nowIso(),
    currentNodeId: "start",
    transcript: [],
    pathMarkers: [],
    clinicalData: [],
    ...overrides,
  };
}
