"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import clsx from "clsx";
import { useAppStore, roleLabel } from "@/lib/store";

const patientLinks = [
  { href: "/", label: "Greeting" },
  { href: "/history", label: "My History" },
  { href: "/booking", label: "Booking" },
  { href: "/messages", label: "Messages" },
];

const staffLinks = [
  { href: "/dashboard", label: "Sessions" },
  { href: "/messages", label: "Messages" },
  { href: "/admin", label: "Admin" },
];

export function NavBar() {
  const pathname = usePathname();
  const router = useRouter();
  const currentUser = useAppStore((s) => s.currentUser());
  const logout = useAppStore((s) => s.logout);

  const links = !currentUser
    ? []
    : currentUser.role === "patient"
    ? patientLinks
    : staffLinks;

  return (
    <header className="sticky top-0 z-40 border-b border-forest-100 bg-white/85 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-forest-600 text-white text-lg">
            🌿
          </span>
          <span className="text-lg font-semibold text-forest-900">Triana</span>
        </Link>

        {currentUser && (
          <nav className="hidden sm:flex items-center gap-1">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={clsx(
                  "rounded-full px-4 py-2 text-sm font-medium organic-transition",
                  pathname === link.href
                    ? "bg-forest-100 text-forest-800"
                    : "text-muted hover:bg-forest-50 hover:text-forest-800"
                )}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        )}

        <div className="flex items-center gap-3">
          {currentUser ? (
            <>
              <div className="hidden sm:flex flex-col text-right leading-tight">
                <span className="text-sm font-medium text-forest-900">{currentUser.name}</span>
                <span className="text-xs text-muted">{roleLabel(currentUser.role)}</span>
              </div>
              <button
                onClick={() => {
                  logout();
                  router.push("/login");
                }}
                className="rounded-full border border-forest-200 px-3 py-1.5 text-xs font-medium text-forest-700 hover:bg-forest-50 organic-transition"
              >
                Sign out
              </button>
            </>
          ) : (
            <Link
              href="/login"
              className="rounded-full bg-forest-600 px-4 py-2 text-sm font-medium text-white hover:bg-forest-700 organic-transition"
            >
              Sign in
            </Link>
          )}
        </div>
      </div>
      {currentUser && (
        <nav className="flex sm:hidden gap-1 overflow-x-auto px-4 pb-2">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={clsx(
                "shrink-0 rounded-full px-3 py-1.5 text-xs font-medium organic-transition",
                pathname === link.href
                  ? "bg-forest-100 text-forest-800"
                  : "text-muted hover:bg-forest-50"
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
