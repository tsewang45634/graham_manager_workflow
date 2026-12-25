import type { Metadata } from "next";
import { Mukta, Poppins } from "next/font/google";
import "./globals.css";

const title = Poppins({ variable: "--title", weight: ["500", "600"], subsets: ["latin", "devanagari"] });
const body = Mukta({ variable: "--body", weight: ["400", "500", "600", "700"], subsets: ["latin", "devanagari"] });

export const metadata: Metadata = {
  title: { default: "Grahak Manager", template: "%s | Grahak Manager" },
  description: "AI brings in leads, and the system helps turn them into customers.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={`${title.variable} ${body.variable}`}><body>{children}</body></html>;
}
