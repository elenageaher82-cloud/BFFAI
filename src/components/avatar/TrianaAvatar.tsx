"use client";

import { Canvas } from "@react-three/fiber";
import clsx from "clsx";
import { useAvatarStore } from "@/lib/avatarStore";
import { TrianaHead } from "@/components/avatar/TrianaHead";

interface TrianaAvatarProps {
  /** "corner" renders a small floating bubble; "stage" renders large and inline. */
  variant?: "corner" | "stage";
  className?: string;
}

export function TrianaAvatar({ variant = "corner", className }: TrianaAvatarProps) {
  const { expression, mouthAmplitude, isSpeaking, isListening, subtitle } = useAvatarStore();

  const isStage = variant === "stage";

  return (
    <div
      className={clsx(
        "relative flex flex-col items-center",
        isStage ? "w-full max-w-md mx-auto" : "w-full h-full",
        className
      )}
    >
      <div
        className={clsx(
          "relative rounded-full overflow-hidden bg-gradient-to-b from-forest-50 to-white organic-transition",
          isStage ? "aspect-square w-full shadow-[var(--shadow-lift)]" : "aspect-square w-full",
          isListening && "ring-4 ring-sun/60",
          expression === "priority" && "ring-4 ring-alert/70"
        )}
      >
        <Canvas camera={{ position: [0, 0, 3.2], fov: 40 }} shadows dpr={[1, 1.5]}>
          <TrianaHead
            expression={expression}
            mouthAmplitude={mouthAmplitude}
            isSpeaking={isSpeaking}
            isListening={isListening}
          />
        </Canvas>
        {isListening && (
          <span className="absolute bottom-2 right-2 flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sun opacity-75" />
            <span className="relative inline-flex rounded-full h-3 w-3 bg-sun" />
          </span>
        )}
      </div>

      {isStage && subtitle && (
        <div className="mt-4 max-w-sm rounded-[var(--radius-md)] bg-white/90 backdrop-blur border border-forest-100 px-4 py-3 text-sm text-forest-900 shadow-[var(--shadow-soft)] organic-transition">
          {subtitle}
        </div>
      )}
    </div>
  );
}
