import type { FlowNode } from "@/types";
// Relative path (not "@/lib/...") so the Node test runner can resolve it.
import { emergencyContacts } from "./emergency.ts";

/**
 * Default adaptive triage flow graph. Practitioners/admins can define
 * additional graphs (TreatmentProgram.entryNodeId) that share this same
 * node shape, loaded via QR code entry points.
 */
export const defaultFlow: Record<string, FlowNode> = {
  start: {
    id: "start",
    kind: "question",
    prompt: "What's the main reason for your visit today?",
    captureKey: "chiefComplaint",
    next: "symptom-onset",
  },
  "symptom-onset": {
    id: "symptom-onset",
    kind: "question",
    prompt: "When did this start?",
    captureKey: "onset",
    options: [
      { label: "Just now / within the hour", next: "severity", urgencyWeight: 15 },
      { label: "Today", next: "severity", urgencyWeight: 8 },
      { label: "A few days ago", next: "severity", urgencyWeight: 2 },
      { label: "More than a week ago", next: "severity", urgencyWeight: 0 },
    ],
  },
  severity: {
    id: "severity",
    kind: "question",
    prompt: "On a scale of 1-10, how severe is it right now?",
    captureKey: "severity",
    options: [
      { label: "1-3 — mild", next: "red-flags", urgencyWeight: 0 },
      { label: "4-6 — moderate", next: "red-flags", urgencyWeight: 10 },
      { label: "7-8 — severe", next: "red-flags", urgencyWeight: 22 },
      { label: "9-10 — worst ever", next: "red-flags", urgencyWeight: 35 },
    ],
  },
  "red-flags": {
    id: "red-flags",
    kind: "question",
    prompt:
      "Are you experiencing any of the following: difficulty breathing, chest pain, severe bleeding, or loss of consciousness?",
    captureKey: "redFlags",
    options: [
      {
        label: "Yes, one or more of these",
        next: "priority-trigger",
        urgencyWeight: 60,
        keywords: ["chest pain", "can't breathe", "cant breathe", "bleeding", "unconscious", "yes"],
      },
      { label: "No", next: "history", urgencyWeight: 0, keywords: ["no", "none"] },
    ],
  },
  "priority-trigger": {
    id: "priority-trigger",
    kind: "priority-trigger",
    // Must not promise that anyone is contacted: nothing is sent to a
    // practitioner, and a patient waiting for a call back could lose time.
    prompt: `Based on what you've told me, this could be serious. If this is an emergency or you feel unsafe, call ${emergencyContacts.emergency.name} now. I've marked your check-in as priority, but I can't contact anyone for you.`,
    next: "clinical-detail",
  },
  history: {
    id: "history",
    kind: "question",
    prompt: "Do you have any relevant medical history or conditions I should know about?",
    captureKey: "medicalHistory",
    next: "medications",
  },
  medications: {
    id: "medications",
    kind: "question",
    prompt: "Are you currently taking any medications?",
    captureKey: "medications",
    next: "clinical-detail",
  },
  "clinical-detail": {
    id: "clinical-detail",
    kind: "question",
    prompt: "Anything else you'd like to add before we wrap up?",
    captureKey: "additionalNotes",
    next: "summary",
  },
  summary: {
    id: "summary",
    kind: "end",
    prompt:
      "Thank you. I've put together a summary for your care team, and you can review or book a follow-up from here.",
  },
};

/**
 * Sentiment / urgency keyword scanner. Runs over free-text answers to catch
 * urgent language even when the patient didn't pick the flagged option, and
 * can promote a session straight into the priority flow.
 */
const SELF_HARM_PATTERN =
  /suicid|kill(ing)? myself|end(ing)? (it all|my life)|want to die|self[- ]?harm|hurt(ing)? myself/i;

/** True when free text suggests self-harm risk, so crisis support should be shown. */
export function mentionsSelfHarm(text: string): boolean {
  return SELF_HARM_PATTERN.test(text);
}

const URGENT_KEYWORDS: { term: RegExp; weight: number }[] = [
  { term: /can'?t breathe|difficulty breathing|shortness of breath/i, weight: 60 },
  { term: /chest pain|crushing pain/i, weight: 55 },
  { term: /severe bleeding|won'?t stop bleeding/i, weight: 55 },
  { term: /unconscious|passed out|fainted/i, weight: 55 },
  { term: SELF_HARM_PATTERN, weight: 70 },
  { term: /stroke|slurred speech|numb(ness)? (on |in )?(one side|face)/i, weight: 60 },
  { term: /severe|unbearable|worst pain/i, weight: 20 },
  { term: /emergency|urgent|help now/i, weight: 25 },
  { term: /worse|worsening|getting worse/i, weight: 10 },
];

export interface UrgencyAssessment {
  scoreDelta: number;
  matchedTerms: string[];
  triggersPriority: boolean;
}

export function assessUrgency(text: string): UrgencyAssessment {
  const matchedTerms: string[] = [];
  let scoreDelta = 0;
  for (const { term, weight } of URGENT_KEYWORDS) {
    if (term.test(text)) {
      matchedTerms.push(term.source);
      scoreDelta += weight;
    }
  }
  return {
    scoreDelta,
    matchedTerms,
    triggersPriority: scoreDelta >= PRIORITY_THRESHOLD,
  };
}

/** Running urgency score at which a session is escalated to the priority flow. */
export const PRIORITY_THRESHOLD = 50;

export const PRIORITY_NODE_ID = "priority-trigger";

/**
 * Picks the node to move to after an answer. A session crossing the priority
 * threshold is routed through the priority-trigger node exactly once: the score
 * never drops back below the threshold, so without the `priorityAlreadyTriggered`
 * guard every later answer would bounce the patient back into the priority node
 * and they could never reach the summary.
 */
export function resolveNextNode({
  proposedNext,
  projectedScore,
  priorityAlreadyTriggered,
}: {
  proposedNext: string;
  projectedScore: number;
  priorityAlreadyTriggered: boolean;
}): string {
  if (priorityAlreadyTriggered) {
    return proposedNext === PRIORITY_NODE_ID
      ? defaultFlow[PRIORITY_NODE_ID].next!
      : proposedNext;
  }
  if (proposedNext === PRIORITY_NODE_ID || projectedScore >= PRIORITY_THRESHOLD) {
    return PRIORITY_NODE_ID;
  }
  return proposedNext;
}

export function urgencyLevelForScore(score: number): "routine" | "elevated" | "priority" {
  if (score >= PRIORITY_THRESHOLD) return "priority";
  if (score >= 20) return "elevated";
  return "routine";
}
