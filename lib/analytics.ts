export type AnalyticsConfig = {
  ga4Id: string | null;
  adsId: string | null;
  leadLabel: string | null;
  callLabel: string | null;
  scriptSrc: string;
  inlineScript: string;
};

function cleanEnv(value: string | undefined): string {
  return value?.trim() ?? "";
}

function validGa4(value: string): string | null {
  return /^G-[A-Z0-9]+$/.test(value) ? value : null;
}

function validAds(value: string): string | null {
  return /^AW-\d+$/.test(value) ? value : null;
}

function validLabel(value: string): string | null {
  return /^[A-Za-z0-9_-]+$/.test(value) ? value : null;
}

/** Public GA4 measurement id. Override with NEXT_PUBLIC_GA_MEASUREMENT_ID. */
export const DEFAULT_GA_MEASUREMENT_ID = "G-ZVTHKNT7NJ";

/**
 * PLACEHOLDER — Google Ads conversion is not installed.
 * There is no conversion ID or label yet. Do not guess an AW- id.
 * When the quote-form conversion action exists, set both env vars
 * (or replace these empty strings) and redeploy:
 *   NEXT_PUBLIC_GOOGLE_ADS_ID=AW-XXXXXXXXX
 *   NEXT_PUBLIC_GOOGLE_ADS_LEAD_LABEL=<form conversion label>
 * Optional phone-click conversion:
 *   NEXT_PUBLIC_GOOGLE_ADS_CALL_LABEL=<call conversion label>
 * Until the id and a label are real, no Ads config or conversion hit is sent.
 * GA4 still receives generate_lead on a successful quote form.
 */
export const GOOGLE_ADS_CONVERSION_ID = ""; // AW-XXXXXXXXX
export const GOOGLE_ADS_CONVERSION_LABEL = ""; // form conversion label

function measurementId(): string {
  const override = validGa4(cleanEnv(process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID));
  return override ?? DEFAULT_GA_MEASUREMENT_ID;
}

function adsConversion(): { adsId: string | null; leadLabel: string | null; callLabel: string | null } {
  const adsId = validAds(
    cleanEnv(process.env.NEXT_PUBLIC_GOOGLE_ADS_ID) || GOOGLE_ADS_CONVERSION_ID,
  );
  if (!adsId) return { adsId: null, leadLabel: null, callLabel: null };
  return {
    adsId,
    leadLabel: validLabel(
      cleanEnv(process.env.NEXT_PUBLIC_GOOGLE_ADS_LEAD_LABEL) || GOOGLE_ADS_CONVERSION_LABEL,
    ),
    callLabel: validLabel(cleanEnv(process.env.NEXT_PUBLIC_GOOGLE_ADS_CALL_LABEL)),
  };
}

/** GA4 is always configured. Ads stays off until the placeholder above is filled in. */
export function getAnalyticsConfig(): AnalyticsConfig {
  const ga4Id = measurementId();
  const ads = adsConversion();
  const commands = ["gtag('js', new Date());", `gtag('config', '${ga4Id}');`];
  if (ads.adsId) commands.push(`gtag('config', '${ads.adsId}');`);

  return {
    ga4Id,
    adsId: ads.adsId,
    leadLabel: ads.leadLabel,
    callLabel: ads.callLabel,
    scriptSrc: `https://www.googletagmanager.com/gtag/js?id=${ga4Id}`,
    inlineScript: [
      "window.dataLayer = window.dataLayer || [];",
      "function gtag(){dataLayer.push(arguments);}",
      "window.gtag = gtag;",
      ...commands,
    ].join("\n"),
  };
}

type GtagWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
};

function sendGtag(...params: unknown[]) {
  if (typeof window === "undefined") return;
  const target = window as GtagWindow;
  target.dataLayer = target.dataLayer || [];
  if (typeof target.gtag !== "function") {
    target.gtag = function gtag() {
      // gtag.js consumes the Arguments object, not a rest array.
      // eslint-disable-next-line prefer-rest-params
      target.dataLayer?.push(arguments);
    };
  }
  target.gtag(...params);
}

/** Form success only. Phone clicks must not use this event. */
export function trackLeadForm(service: string) {
  if (typeof window === "undefined") return;
  const target = window as GtagWindow;
  target.dataLayer = target.dataLayer || [];
  target.dataLayer.push({
    event: "generate_lead",
    method: "form",
    service,
  });

  const config = getAnalyticsConfig();
  if (!config) return;

  sendGtag("event", "generate_lead", { method: "form", service });
  if (config.adsId && config.leadLabel) {
    sendGtag("event", "conversion", {
      send_to: `${config.adsId}/${config.leadLabel}`,
    });
  }
}

/** Call-click conversion. Does not emit generate_lead. */
export function trackPhoneClick() {
  const config = getAnalyticsConfig();
  if (!config) return;
  if (config.ga4Id) {
    sendGtag("event", "phone_click");
  }
  if (config.adsId && config.callLabel) {
    sendGtag("event", "conversion", {
      send_to: `${config.adsId}/${config.callLabel}`,
    });
  }
}

export function trackPageView(path: string) {
  const config = getAnalyticsConfig();
  if (!config?.ga4Id) return;
  sendGtag("config", config.ga4Id, { page_path: path });
}
