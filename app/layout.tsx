import type { Metadata } from "next";
import { DM_Sans } from "next/font/google";
import "./globals.css";

const ui = DM_Sans({ subsets: ["latin"], variable: "--font-ui", display: "swap" });

const SITE = "https://trading-journals-flax.vercel.app";
const DESC = "Record every trade, review your results, and find what really works for you.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: "Trading Journals",
  description: DESC,
  openGraph: { title: "Trading Journals", description: DESC, url: SITE, siteName: "Trading Journals", type: "website" },
  twitter: { card: "summary", title: "Trading Journals", description: DESC },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={ui.variable}>
      <body>{children}</body>
    </html>
  );
}
