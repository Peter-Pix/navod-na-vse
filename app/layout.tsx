import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL || "http://localhost:3109"),
  title: {
    default: "Návod na Vše — Univerzální systém manuálů",
    template: "%s — Návod na Vše",
  },
  description:
    "Zeptej se → dostaneš cestu → projdi ji. AI generuje strukturované manuály pro cokoliv — od routeru po pondělí.",
  keywords: ["návod", "manuál", "AI", "jak na to", "tutoriál", "česky"],
  openGraph: {
    title: "Návod na Vše — Univerzální systém manuálů",
    description:
      "AI generuje strukturované manuály pro cokoliv — od routeru po pondělí.",
    type: "website",
    locale: "cs_CZ",
    siteName: "Návod na Vše",
  },
  twitter: {
    card: "summary_large_image",
    title: "Návod na Vše — Univerzální systém manuálů",
    description:
      "AI generuje strukturované manuály pro cokoliv — od routeru po pondělí.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="cs" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
