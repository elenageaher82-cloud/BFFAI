import { HTMLAttributes } from "react";
import clsx from "clsx";
import type { UrgencyLevel } from "@/types";

type Tone = "forest" | "sun" | "alert" | "neutral";

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: Tone;
}

const toneClasses: Record<Tone, string> = {
  forest: "bg-forest-100 text-forest-800",
  sun: "bg-amber-100 text-amber-800",
  alert: "bg-alert-soft text-alert",
  neutral: "bg-gray-100 text-gray-700",
};

export function Badge({ className, tone = "forest", ...props }: BadgeProps) {
  return (
    <span
      className={clsx(
        "inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold tracking-wide",
        toneClasses[tone],
        className
      )}
      {...props}
    />
  );
}

const urgencyTone: Record<UrgencyLevel, Tone> = {
  routine: "forest",
  elevated: "sun",
  priority: "alert",
};

const urgencyLabel: Record<UrgencyLevel, string> = {
  routine: "Routine",
  elevated: "Elevated",
  priority: "Priority",
};

export function UrgencyBadge({ urgency }: { urgency: UrgencyLevel }) {
  return (
    <Badge tone={urgencyTone[urgency]} className={urgency === "priority" ? "animate-priority-pulse" : ""}>
      {urgency === "priority" ? "⚠ " : ""}
      {urgencyLabel[urgency]}
    </Badge>
  );
}
