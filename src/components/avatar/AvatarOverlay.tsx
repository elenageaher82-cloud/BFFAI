"use client";

import { useAvatarStore } from "@/lib/avatarStore";
import { TrianaAvatar } from "@/components/avatar/TrianaAvatar";
import clsx from "clsx";

/**
 * Always-mounted floating Triana presence. Renders a compact corner bubble
 * on every screen except when a page opts into the full "stage" dock (e.g.
 * the Greeting screen), keeping the avatar visible throughout the journey.
 */
export function AvatarOverlay() {
  const { dock, subtitle, isSpeaking, voiceEnabled, toggleVoice } = useAvatarStore();

  if (dock === "stage") return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-2">
      {subtitle && isSpeaking && (
        <div className="max-w-[220px] rounded-[var(--radius-md)] bg-white border border-forest-100 shadow-[var(--shadow-soft)] px-3 py-2 text-xs text-forest-900 organic-transition">
          {subtitle}
        </div>
      )}
      <div className="flex items-end gap-2">
        <button
          onClick={toggleVoice}
          title={voiceEnabled ? "Mute Triana's voice" : "Enable Triana's voice"}
          className={clsx(
            "h-9 w-9 rounded-full bg-white border border-forest-200 shadow-[var(--shadow-soft)] text-forest-700 flex items-center justify-center text-sm organic-transition hover:bg-forest-50"
          )}
        >
          {voiceEnabled ? "🔊" : "🔇"}
        </button>
        <div className="h-20 w-20 animate-float">
          <TrianaAvatar variant="corner" />
        </div>
      </div>
    </div>
  );
}
