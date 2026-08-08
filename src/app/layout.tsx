import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AppHydrator } from "@/components/AppHydrator";
import { NavBar } from "@/components/layout/NavBar";
import { AvatarOverlay } from "@/components/avatar/AvatarOverlay";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Triana — Health Triage Portal",
  description: "A calm, adaptive AI triage companion for your care journey.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <AppHydrator>
          <NavBar />
          <main className="flex-1">{children}</main>
          <AvatarOverlay />
        </AppHydrator>
      </body>
    </html>
  );
}
