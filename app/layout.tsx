import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

// Vercel fills this in with the project's real domain, so link previews
// on Instagram and Facebook get a full image address.
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const metadata: Metadata = {
  metadataBase: new URL(host ? `https://${host}` : "http://localhost:3000"),
  title: "Мөсөн Хүн 50 | Moson Hun 50",
  description: "Хөвсгөл нуур, 2027 оны 2-р сарын 27. 50, 21, 5 км. Хүлээлгийн жагсаалтад нэгдээрэй.",
  openGraph: { type: "website", url: "/" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { viewportFit: "cover", themeColor: "#081521" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="mn">
      <body>{children}</body>
    </html>
  );
}
