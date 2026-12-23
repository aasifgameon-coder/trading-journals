import type { Metadata } from "next";
import { DM_Sans } from "next/font/google";
import "./globals.css";

const ui = DM_Sans({ subsets: ["latin"], variable: "--font-ui", display: "swap" });

export const metadata: Metadata = {
  title: "Trading Journals",
  description: "Record every trade, review your results, and find what really works for you.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={ui.variable}>
      <body>{children}</body>
    </html>
  );
}
