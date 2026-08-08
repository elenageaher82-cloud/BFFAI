"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useAppStore } from "@/lib/store";

function subscribe(callback: () => void) {
  return useAppStore.persist.onFinishHydration(callback);
}
function getSnapshot() {
  return useAppStore.persist.hasHydrated();
}
function getServerSnapshot() {
  return false;
}

/**
 * Rehydrates the persisted zustand store on the client only, avoiding
 * SSR/client markup mismatches from reading localStorage during render.
 */
export function AppHydrator({ children }: { children: React.ReactNode }) {
  const hydrated = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useEffect(() => {
    useAppStore.persist.rehydrate();
  }, []);

  if (!hydrated) {
    return (
      <div className="min-h-dvh flex items-center justify-center text-forest-600 text-sm">
        Loading Triana…
      </div>
    );
  }

  return <>{children}</>;
}
