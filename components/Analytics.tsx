import Script from "next/script";
import { getAnalyticsConfig } from "@/lib/analytics";
import { AnalyticsEvents } from "@/components/AnalyticsEvents";

export function Analytics() {
  const config = getAnalyticsConfig();
  if (!config) return null;

  return (
    <>
      <Script id="gtag-init" strategy="afterInteractive">
        {config.inlineScript}
      </Script>
      <Script src={config.scriptSrc} strategy="afterInteractive" />
      <AnalyticsEvents />
    </>
  );
}
