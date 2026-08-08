"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import Link from "next/link";
import type { TreatmentProgram } from "@/types";

export function QrTile({ program }: { program: TreatmentProgram }) {
  const [dataUrl, setDataUrl] = useState<string | null>(null);

  useEffect(() => {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    QRCode.toDataURL(`${origin}/qr/${program.id}`, {
      color: { dark: "#1d532e", light: "#ffffff00" },
      margin: 1,
      width: 160,
    })
      .then(setDataUrl)
      .catch(() => setDataUrl(null));
  }, [program.id]);

  return (
    <Link
      href={`/qr/${program.id}`}
      className="flex flex-col items-center gap-3 rounded-[var(--radius-lg)] border border-forest-100 bg-white p-4 text-center organic-transition hover:shadow-[var(--shadow-lift)] hover:-translate-y-0.5"
    >
      <div className="grid h-28 w-28 place-items-center rounded-[var(--radius-md)] bg-forest-50">
        {dataUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={dataUrl} alt={`QR code for ${program.name}`} className="h-24 w-24" />
        ) : (
          <span className="text-2xl">🔗</span>
        )}
      </div>
      <div>
        <p className="text-sm font-semibold text-forest-900">{program.name}</p>
        <p className="mt-0.5 text-xs text-muted">{program.description}</p>
      </div>
    </Link>
  );
}
