import type { Metadata } from "next";
import { About } from "@/components/About";
import { Contact } from "@/components/Contact";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { PhotoShowcase } from "@/components/PhotoShowcase";
import { Services } from "@/components/Services";
import { SiteJsonLd } from "@/components/SiteJsonLd";
import { TrustBar } from "@/components/TrustBar";
import { WhyChoose } from "@/components/WhyChoose";
import { COMPANY_NAME, HOME_DESCRIPTION, HOME_TITLE, SITE_URL } from "@/lib/constants";

export const metadata: Metadata = {
  title: HOME_TITLE,
  description: HOME_DESCRIPTION,
  alternates: {
    canonical: SITE_URL,
  },
  openGraph: {
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    url: SITE_URL,
    siteName: COMPANY_NAME,
    type: "website",
    locale: "en_US",
    images: [
      {
        url: "/numar-electric-logo-green.png",
        width: 450,
        height: 516,
        alt: COMPANY_NAME,
      },
    ],
  },
  twitter: {
    card: "summary",
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
  },
};

export default function Home() {
  return (
    <>
      <SiteJsonLd />
      <Header />
      <main>
        <About />
        <TrustBar />
        <Services />
        <PhotoShowcase />
        <WhyChoose />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
