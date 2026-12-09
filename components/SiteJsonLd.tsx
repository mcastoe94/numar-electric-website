import { homepageJsonLd, serializeJsonLd } from "@/lib/schema";

export function SiteJsonLd() {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(homepageJsonLd()) }}
    />
  );
}
