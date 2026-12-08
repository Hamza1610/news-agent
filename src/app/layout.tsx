import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PulseWire | AI News Research Agent",
  description:
    "Autonomous Explorer, Analyst, and Editor AI agents researching daily news and live online topics.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#f8f7f4] text-stone-900">
        {children}
      </body>
    </html>
  );
}
