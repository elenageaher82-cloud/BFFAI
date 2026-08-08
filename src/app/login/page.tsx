"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardBody } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Label } from "@/components/ui/Input";
import { useAppStore } from "@/lib/store";

const demoAccounts = [
  { label: "Patient — Jordan Rivers", email: "jordan.rivers@example.com" },
  { label: "Practitioner — Dr. Maya Chen", email: "maya.chen@clinic.example" },
  { label: "Admin — Sam Okafor", email: "sam.okafor@clinic.example" },
];

export default function LoginPage() {
  const router = useRouter();
  const login = useAppStore((s) => s.login);
  const registerPatient = useAppStore((s) => s.registerPatient);

  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [dob, setDob] = useState("");

  function handleLogin(target?: string) {
    const value = target ?? email;
    const user = login(value);
    if (!user) {
      setError("No account found with that email. Try a demo account or register below.");
      return;
    }
    router.push("/");
  }

  function handleRegister() {
    if (!name.trim() || !email.trim()) {
      setError("Name and email are required.");
      return;
    }
    registerPatient(name.trim(), email.trim(), dob || undefined);
    router.push("/");
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="mb-8 text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-forest-600 text-2xl text-white">
          🌿
        </span>
        <h1 className="mt-4 text-2xl font-semibold text-forest-900">Welcome to Triana</h1>
        <p className="mt-1 text-sm text-muted">Your calm, guided path to the right care.</p>
      </div>

      <Card>
        <CardBody className="space-y-5">
          <div className="flex rounded-full bg-forest-50 p-1 text-sm">
            <button
              className={`flex-1 rounded-full py-1.5 organic-transition ${mode === "login" ? "bg-white shadow-[var(--shadow-soft)] text-forest-900" : "text-muted"}`}
              onClick={() => setMode("login")}
            >
              Sign in
            </button>
            <button
              className={`flex-1 rounded-full py-1.5 organic-transition ${mode === "register" ? "bg-white shadow-[var(--shadow-soft)] text-forest-900" : "text-muted"}`}
              onClick={() => setMode("register")}
            >
              New patient
            </button>
          </div>

          {mode === "login" ? (
            <>
              <div>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                />
              </div>
              {error && <p className="text-xs text-alert">{error}</p>}
              <Button className="w-full" onClick={() => handleLogin()}>
                Continue
              </Button>

              <div className="pt-2">
                <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted">
                  Demo accounts
                </p>
                <div className="space-y-2">
                  {demoAccounts.map((acc) => (
                    <button
                      key={acc.email}
                      onClick={() => handleLogin(acc.email)}
                      className="w-full rounded-[var(--radius-md)] border border-forest-100 px-3 py-2 text-left text-sm text-forest-800 hover:bg-forest-50 organic-transition"
                    >
                      {acc.label}
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <>
              <div>
                <Label htmlFor="name">Full name</Label>
                <Input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Alex Green" />
              </div>
              <div>
                <Label htmlFor="reg-email">Email</Label>
                <Input
                  id="reg-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                />
              </div>
              <div>
                <Label htmlFor="dob">Date of birth</Label>
                <Input id="dob" type="date" value={dob} onChange={(e) => setDob(e.target.value)} />
              </div>
              {error && <p className="text-xs text-alert">{error}</p>}
              <Button className="w-full" onClick={handleRegister}>
                Create account
              </Button>
            </>
          )}
        </CardBody>
      </Card>

      <p className="mt-6 text-center text-xs text-muted">
        Your data stays on this device for this demo and is never shared with third parties.
      </p>
    </div>
  );
}
