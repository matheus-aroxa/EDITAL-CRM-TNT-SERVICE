import type { Metadata } from "next";
import "@fontsource-variable/manrope";
import "./globals.css";

export const metadata: Metadata = {
  title: "CRM · TNT Service",
  description: "CRM tecnico-commerciale TNT Service",
  icons: { icon: "/brand/tnt-logo.png" },
};

// Sistema somente em italiano (escopo 2.6)
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it">
      <body>{children}</body>
    </html>
  );
}
