import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Lead Radar AI",
  description: "Find real buyers already looking for what you sell.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
