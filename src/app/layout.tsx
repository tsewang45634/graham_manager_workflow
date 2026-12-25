import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import { THEME_SCRIPT } from "@/lib/theme-script";
import "./globals.css";

const poppins = Poppins({ variable: "--font", weight: ["400", "500", "600"], subsets: ["latin", "devanagari"] });

export const metadata: Metadata = {
  title: { default: "Grahak Manager", template: "%s | Grahak Manager" },
  description: "AI brings in leads, and the system helps turn them into customers.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // The script adds data-theme to <html> before React starts, so that one difference is expected.
  return (
    <html lang="en" className={poppins.variable} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} /></head>
      <body>{children}</body>
    </html>
  );
}
