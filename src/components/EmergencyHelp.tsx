import clsx from "clsx";
import { emergencyContacts } from "@/lib/emergency";

const linkClasses =
  "inline-flex items-center justify-center rounded-full font-medium organic-transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest-400 focus-visible:ring-offset-2";

/**
 * Tap-to-call emergency (and, when self-harm was mentioned, crisis line)
 * contacts. `compact` is the persistent reminder shown after the priority
 * screen; the full version is shown on the priority screen itself.
 */
export function EmergencyHelp({ showCrisis, compact = false }: { showCrisis: boolean; compact?: boolean }) {
  const { emergency, crisis } = emergencyContacts;

  if (compact) {
    return (
      <div className="rounded-[var(--radius-md)] border border-alert/30 bg-alert-soft px-4 py-3 text-sm text-forest-900">
        If things get worse or you feel unsafe, call{" "}
        <a href={`tel:${emergency.tel}`} className="font-semibold text-alert underline">
          {emergency.name} ({emergency.number})
        </a>
        {showCrisis && (
          <>
            {" "}or{" "}
            <a href={`tel:${crisis.tel}`} className="font-semibold text-alert underline">
              {crisis.name} ({crisis.number})
            </a>
          </>
        )}
        .
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
      <a href={`tel:${emergency.tel}`} className={clsx(linkClasses, "bg-alert px-6 py-3.5 text-base text-white hover:bg-red-700")}>
        Call {emergency.name} ({emergency.number})
      </a>
      {showCrisis && (
        <a
          href={`tel:${crisis.tel}`}
          className={clsx(linkClasses, "border border-alert/40 bg-white px-6 py-3.5 text-base text-alert hover:bg-alert-soft")}
        >
          Call {crisis.name} {crisis.number}
        </a>
      )}
    </div>
  );
}
