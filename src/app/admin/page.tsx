"use client";

import { useState } from "react";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { Card, CardBody, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Label, Textarea } from "@/components/ui/Input";
import { QrTile } from "@/components/QrTile";
import { useAppStore } from "@/lib/store";
import { defaultFlow } from "@/lib/triageFlow";

const swatches = ["#2E8B4A", "#328246", "#57A668", "#8FC399", "#6B5A45", "#F4B942"];

function AdminContent() {
  const currentUser = useAppStore((s) => s.currentUser());
  const programs = useAppStore((s) => s.programs);
  const addProgram = useAppStore((s) => s.addProgram);
  const toggleProgram = useAppStore((s) => s.toggleProgram);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState(swatches[0]);

  function createProgram() {
    if (!currentUser || !name.trim()) return;
    addProgram({
      name: name.trim(),
      description: description.trim() || "Custom protocol",
      entryNodeId: "start",
      color,
      createdBy: currentUser.id,
      active: true,
    });
    setName("");
    setDescription("");
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-2xl font-semibold text-forest-900">Admin & practitioner portal</h1>
      <p className="mt-1 text-sm text-muted">
        Configure treatment programs and generate QR entry points for the adaptive triage flow.
      </p>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <Card>
          <CardBody className="space-y-4">
            <CardTitle>New treatment program</CardTitle>
            <div>
              <Label>Name</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Pediatric fever check" />
            </div>
            <div>
              <Label>Description</Label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                placeholder="Brief protocol summary shown to patients"
              />
            </div>
            <div>
              <Label>Accent color</Label>
              <div className="flex gap-2">
                {swatches.map((c) => (
                  <button
                    key={c}
                    onClick={() => setColor(c)}
                    className={`h-8 w-8 rounded-full border-2 organic-transition ${
                      color === c ? "border-forest-900" : "border-transparent"
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
            <Button className="w-full" onClick={createProgram} disabled={!name.trim()}>
              Create program
            </Button>
          </CardBody>
        </Card>

        <Card>
          <CardBody>
            <CardTitle>Adaptive flow structure (read-only)</CardTitle>
            <p className="mt-1 text-xs text-muted">
              All programs currently share this base intake graph. Priority triggers fire
              automatically when urgency crosses threshold.
            </p>
            <ol className="mt-4 space-y-2">
              {Object.values(defaultFlow).map((node) => (
                <li
                  key={node.id}
                  className="rounded-[var(--radius-md)] border border-forest-100 px-3 py-2 text-sm"
                >
                  <span className="font-mono text-xs text-forest-500">{node.id}</span>{" "}
                  <span className="text-forest-900">{node.prompt}</span>
                  {node.kind === "priority-trigger" && (
                    <span className="ml-2 rounded-full bg-alert-soft px-2 py-0.5 text-[10px] font-semibold text-alert">
                      PRIORITY
                    </span>
                  )}
                </li>
              ))}
            </ol>
          </CardBody>
        </Card>
      </div>

      <div className="mt-10">
        <h2 className="text-lg font-semibold text-forest-900">Programs & QR entry points</h2>
        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
          {programs.map((p) => (
            <div key={p.id} className="space-y-2">
              <QrTile program={p} />
              <button
                onClick={() => toggleProgram(p.id)}
                className={`w-full rounded-full px-3 py-1.5 text-xs font-medium organic-transition ${
                  p.active
                    ? "bg-forest-100 text-forest-800 hover:bg-forest-200"
                    : "bg-gray-100 text-gray-500 hover:bg-gray-200"
                }`}
              >
                {p.active ? "Active — click to disable" : "Disabled — click to enable"}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function AdminPage() {
  return (
    <RequireAuth roles={["admin", "practitioner"]}>
      <AdminContent />
    </RequireAuth>
  );
}
