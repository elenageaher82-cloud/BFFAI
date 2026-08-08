// Core domain types for the Triana health triage portal.

export type Role = "patient" | "practitioner" | "admin";

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: Role;
  dateOfBirth?: string;
  createdAt: string;
  /** Chronological log of significant account/history events. */
  historyLog: HistoryLogEntry[];
}

export interface HistoryLogEntry {
  id: string;
  timestamp: string;
  label: string;
  detail?: string;
}

export type UrgencyLevel = "routine" | "elevated" | "priority";

export type SessionStatus =
  | "in_progress"
  | "completed"
  | "handed_off"
  | "booked";

/** One question/answer exchange captured during a triage session. */
export interface TranscriptTurn {
  id: string;
  timestamp: string;
  speaker: "triana" | "patient";
  text: string;
  /** Node id in the triage flow graph this turn corresponds to, if any. */
  nodeId?: string;
}

/** A breadcrumb of which nodes the adaptive engine visited, for audit/analytics. */
export interface PathMarker {
  nodeId: string;
  nodeLabel: string;
  timestamp: string;
  answer?: string;
  urgencyDelta?: number;
}

export interface ClinicalCaptureField {
  key: string;
  label: string;
  value: string;
}

export interface TriageSession {
  id: string;
  patientId: string;
  status: SessionStatus;
  urgency: UrgencyLevel;
  urgencyScore: number;
  startedAt: string;
  updatedAt: string;
  completedAt?: string;
  /** Treatment protocol this session was seeded from, e.g. via QR entry. */
  protocolId?: string;
  transcript: TranscriptTurn[];
  pathMarkers: PathMarker[];
  clinicalData: ClinicalCaptureField[];
  /** Free-text primary complaint captured at greeting. */
  chiefComplaint?: string;
  /** True once the AI has confirmed a repeat visitor's status is stable. */
  stableStatusConfirmed?: boolean;
  currentNodeId: string;
  bookingId?: string;
}

export interface TreatmentProgram {
  id: string;
  name: string;
  description: string;
  /** Root node id of the flow graph used when this protocol is loaded. */
  entryNodeId: string;
  color: string;
  createdBy: string;
  createdAt: string;
  active: boolean;
}

export interface CollaborationNote {
  id: string;
  sessionId: string;
  authorId: string;
  authorName: string;
  authorRole: Role;
  body: string;
  createdAt: string;
  /** For threading: parent note id, if this is a reply. */
  parentId?: string;
}

export interface Booking {
  id: string;
  patientId: string;
  sessionId?: string;
  practitionerName: string;
  reason: string;
  start: string;
  end: string;
  createdAt: string;
}

// --- Adaptive triage flow graph ---

export type FlowNodeKind = "question" | "info" | "priority-trigger" | "end";

export interface FlowOption {
  label: string;
  next: string;
  /** Added to the running urgency score when this option is chosen. */
  urgencyWeight?: number;
  /** Keywords that, if typed instead of clicking, still route to this option. */
  keywords?: string[];
}

export interface FlowNode {
  id: string;
  kind: FlowNodeKind;
  prompt: string;
  /** Field key to store free-text answers under in clinicalData. */
  captureKey?: string;
  options?: FlowOption[];
  next?: string;
}
