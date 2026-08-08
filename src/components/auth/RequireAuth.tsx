"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAppStore } from "@/lib/store";
import type { Role } from "@/types";

interface RequireAuthProps {
  roles?: Role[];
  children: React.ReactNode;
}

export function RequireAuth({ roles, children }: RequireAuthProps) {
  const router = useRouter();
  const currentUser = useAppStore((s) => s.currentUser());

  useEffect(() => {
    if (!currentUser) {
      router.replace("/login");
      return;
    }
    if (roles && !roles.includes(currentUser.role)) {
      router.replace("/");
    }
  }, [currentUser, roles, router]);

  if (!currentUser || (roles && !roles.includes(currentUser.role))) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-sm text-muted">
        Checking access…
      </div>
    );
  }

  return <>{children}</>;
}
