import { test } from "node:test";
import assert from "node:assert/strict";
import {
  assessUrgency,
  defaultFlow,
  mentionsSelfHarm,
  PRIORITY_NODE_ID,
  PRIORITY_THRESHOLD,
  resolveNextNode,
} from "./triageFlow.ts";
import { emergencyContacts } from "./emergency.ts";

test("routes to the priority node the first time the threshold is crossed", () => {
  assert.equal(
    resolveNextNode({ proposedNext: "red-flags", projectedScore: PRIORITY_THRESHOLD, priorityAlreadyTriggered: false }),
    PRIORITY_NODE_ID,
  );
});

test("follows the graph below the threshold", () => {
  assert.equal(
    resolveNextNode({ proposedNext: "red-flags", projectedScore: PRIORITY_THRESHOLD - 1, priorityAlreadyTriggered: false }),
    "red-flags",
  );
});

test("does not re-enter the priority node once it has been shown", () => {
  assert.equal(
    resolveNextNode({ proposedNext: "summary", projectedScore: 120, priorityAlreadyTriggered: true }),
    "summary",
  );
});

test("skips past an explicit priority edge once priority has been shown", () => {
  assert.equal(
    resolveNextNode({ proposedNext: PRIORITY_NODE_ID, projectedScore: 120, priorityAlreadyTriggered: true }),
    defaultFlow[PRIORITY_NODE_ID].next,
  );
});

/**
 * Walks the default flow the way the triage page does: options pick by label,
 * free-text nodes get a fixed answer, and the priority node auto-advances.
 */
function walk(choices: Record<string, string>, freeText: string) {
  let nodeId = "start";
  let score = 0;
  const visited: string[] = [];
  for (let step = 0; step < 50; step++) {
    const node = defaultFlow[nodeId];
    visited.push(nodeId);
    if (node.kind === "end") return { visited, score };
    if (node.kind === "priority-trigger") {
      nodeId = node.next!;
      continue;
    }
    const priorityAlreadyTriggered = visited.includes(PRIORITY_NODE_ID);
    if (node.options) {
      const option = node.options.find((o) => o.label === choices[nodeId]) ?? node.options[node.options.length - 1];
      score += option.urgencyWeight ?? 0;
      nodeId = resolveNextNode({ proposedNext: option.next, projectedScore: score, priorityAlreadyTriggered });
    } else {
      score += assessUrgency(freeText).scoreDelta;
      nodeId = resolveNextNode({ proposedNext: node.next ?? "summary", projectedScore: score, priorityAlreadyTriggered });
    }
  }
  assert.fail(`flow did not reach the summary: ${visited.join(" -> ")}`);
}

test("a high-severity patient goes through priority once and reaches the summary", () => {
  const { visited } = walk(
    { "symptom-onset": "Just now / within the hour", severity: "9-10 — worst ever" },
    "nothing else",
  );
  assert.equal(visited.filter((id) => id === PRIORITY_NODE_ID).length, 1);
  assert.equal(visited.at(-1), "summary");
});

test("a red-flag patient goes through priority once and reaches the summary", () => {
  const { visited } = walk({ "red-flags": "Yes, one or more of these" }, "chest pain");
  assert.equal(visited.filter((id) => id === PRIORITY_NODE_ID).length, 1);
  assert.equal(visited.at(-1), "summary");
});

test("a routine patient never enters priority", () => {
  const { visited } = walk(
    { "symptom-onset": "More than a week ago", severity: "1-3 — mild", "red-flags": "No" },
    "mild cough",
  );
  assert.ok(!visited.includes(PRIORITY_NODE_ID));
  assert.equal(visited.at(-1), "summary");
});

test("the priority message names the emergency service and promises no contact", () => {
  const prompt = defaultFlow[PRIORITY_NODE_ID].prompt;
  assert.match(prompt, new RegExp(emergencyContacts.emergency.name));
  assert.match(prompt, /can't contact anyone/);
  assert.doesNotMatch(prompt, /alerting|notif|right away|will call/i);
});

test("self-harm detection covers common phrasings", () => {
  for (const text of [
    "I feel suicidal",
    "thinking about suicide",
    "I want to kill myself",
    "I want to end my life",
    "I've been self-harming",
    "self harm",
    "I keep hurting myself",
    "I just want to die",
  ]) {
    assert.ok(mentionsSelfHarm(text), text);
    assert.ok(assessUrgency(text).triggersPriority, `${text} should trigger priority`);
  }
  assert.ok(!mentionsSelfHarm("sore throat and a cough"));
});
