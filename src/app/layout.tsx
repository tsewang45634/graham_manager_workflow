import type { Metadata } from "next";
import { Inter, Mukta } from "next/font/google";
import "./globals.css";

const inter = Inter({ variable: "--latin", subsets: ["latin"] });
const mukta = Mukta({ variable: "--nepali", weight: ["400", "600", "700"], subsets: ["devanagari"] });

export const metadata: Metadata = {
  title: { default: "Grahak Manager", template: "%s | Grahak Manager" },
  description: "AI brings in leads, and the system helps turn them into customers.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={`${inter.variable} ${mukta.variable}`}><body>{children}</body></html>;
}
