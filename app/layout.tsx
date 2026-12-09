import type { Metadata } from "next";
import { DM_Serif_Display, Geist } from "next/font/google";
import { Analytics } from "@/components/Analytics";
import { AttributionCapture } from "@/components/AttributionCapture";
import { ScrollToTop } from "@/components/ScrollToTop";
import { HOME_DESCRIPTION, HOME_TITLE, SITE_URL } from "@/lib/constants";
import "./globals.css";

const geist = Geist({
  variable: "--font-geist",
  subsets: ["latin"],
});

const dmSerif = DM_Serif_Display({
  variable: "--font-dm-serif",
  subsets: ["latin"],
  weight: "400",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: HOME_TITLE,
  description: HOME_DESCRIPTION,
  keywords: [
    "Arizona electrician",
    "electrical contractor",
    "Phoenix electrician",
    "Scottsdale electrical",
    "panel upgrade",
    "EV charger installation",
  ],
  icons: {
    icon: "/numar-electric-logo-green.png",
    apple: "/numar-electric-logo-green.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geist.variable} ${dmSerif.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-white font-sans text-brand-dark">
        <AttributionCapture />
        <Analytics />
        <ScrollToTop />
        {children}
      </body>
    </html>
  );
}
