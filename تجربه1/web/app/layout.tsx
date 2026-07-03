import type { Metadata } from "next";
import { Cairo, Tajawal } from "next/font/google";
import "./globals.css";

const cairo = Cairo({
  subsets: ["arabic", "latin"],
  variable: "--font-cairo",
  display: "swap",
});

const tajawal = Tajawal({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "700", "800", "900"],
  variable: "--font-tajawal",
  display: "swap",
});

export const metadata: Metadata = {
  title: "AXON 369",
  description: "Pharmaceutical factory management dashboard with camera monitoring and AI API integration.",
  icons: {
    icon: "/axon1.png",
    shortcut: "/axon1.png",
    apple: "/axon1.png",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr" className={`${cairo.variable} ${tajawal.variable}`}>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
