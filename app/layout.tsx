import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Návod na Vše — Univerzální systém manuálů",
  description:
    "Zeptej se → dostaneš cestu → projdi ji. AI generuje strukturované manuály pro cokoliv — od routeru po pondělí.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="cs" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
