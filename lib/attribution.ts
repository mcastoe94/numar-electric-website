export const ATTRIBUTION_STORAGE_KEY = "numar_first_touch";
export const ATTRIBUTION_COOKIE = "numar_attr";
const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 90;
const MAX_VALUE_LENGTH = 500;

const CAMPAIGN_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  "gclid",
  "gbraid",
  "wbraid",
] as const;

export const ATTRIBUTION_KEYS = [
  ...CAMPAIGN_KEYS,
  "landingPage",
  "referrer",
  "submittedPage",
  "capturedAt",
] as const;

export type AttributionKey = (typeof ATTRIBUTION_KEYS)[number];
export type Attribution = Partial<Record<AttributionKey, string>>;

function cleanValue(value: string): string {
  return value.replace(/[\u0000-\u001F\u007F]/g, "").trim().slice(0, MAX_VALUE_LENGTH);
}

export function sanitizeAttribution(input: unknown): Attribution {
  if (!input || typeof input !== "object") return {};
  const source = input as Record<string, unknown>;
  const result: Attribution = {};

  for (const key of ATTRIBUTION_KEYS) {
    const value = source[key];
    if (typeof value !== "string") continue;
    const cleaned = cleanValue(value);
    if (!cleaned) continue;
    if (key === "capturedAt" && !/^\d{4}-\d{2}-\d{2}T/.test(cleaned)) continue;
    result[key] = cleaned;
  }

  return result;
}

function hasCampaign(attribution: Attribution): boolean {
  return CAMPAIGN_KEYS.some((key) => Boolean(attribution[key]));
}

function readCookie(): Attribution | null {
  if (typeof document === "undefined") return null;
  const prefix = `${ATTRIBUTION_COOKIE}=`;
  const pair = document.cookie.split("; ").find((part) => part.startsWith(prefix));
  if (!pair) return null;
  try {
    const parsed = JSON.parse(decodeURIComponent(pair.slice(prefix.length))) as unknown;
    const attribution = sanitizeAttribution(parsed);
    return Object.keys(attribution).length ? attribution : null;
  } catch {
    return null;
  }
}

function writeCookie(attribution: Attribution): void {
  if (typeof document === "undefined") return;
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${ATTRIBUTION_COOKIE}=${encodeURIComponent(JSON.stringify(attribution))}; Path=/; Max-Age=${COOKIE_MAX_AGE_SECONDS}; SameSite=Lax${secure}`;
}

function readSession(): Attribution | null {
  if (typeof sessionStorage === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(ATTRIBUTION_STORAGE_KEY);
    if (!raw) return null;
    const attribution = sanitizeAttribution(JSON.parse(raw) as unknown);
    return Object.keys(attribution).length ? attribution : null;
  } catch {
    return null;
  }
}

function writeSession(attribution: Attribution): void {
  try {
    sessionStorage.setItem(ATTRIBUTION_STORAGE_KEY, JSON.stringify(attribution));
  } catch {
    // Private mode or a full quota should not block the form.
  }
}

function currentLanding(): Attribution {
  const params = new URLSearchParams(window.location.search);
  const attribution: Attribution = {
    landingPage: `${window.location.origin}${window.location.pathname}${window.location.search}`,
    capturedAt: new Date().toISOString(),
  };
  const referrer = document.referrer;
  if (referrer) attribution.referrer = cleanValue(referrer);

  for (const key of CAMPAIGN_KEYS) {
    const value = params.get(key);
    if (value) attribution[key] = cleanValue(value);
  }

  return attribution;
}

function persist(attribution: Attribution): void {
  writeSession(attribution);
  writeCookie(attribution);
}

/**
 * Saves the first landing that carries campaign parameters.
 * Later page views in the visit do not overwrite a saved gclid or UTM set.
 * A direct visit can still be upgraded when a later landing includes them.
 */
export function captureFirstTouch(): Attribution {
  if (typeof window === "undefined") return {};

  const stored = readSession() ?? readCookie();
  const current = currentLanding();

  if (!stored) {
    persist(current);
    return current;
  }

  if (!hasCampaign(stored) && hasCampaign(current)) {
    persist(current);
    return current;
  }

  if (!readSession()) persist(stored);
  return stored;
}

export function readAttribution(): Attribution {
  if (typeof window === "undefined") return {};
  return captureFirstTouch();
}

export function attributionForSubmit(): Attribution {
  const stored = readAttribution();
  if (typeof window === "undefined") return stored;
  return {
    ...stored,
    submittedPage: `${window.location.origin}${window.location.pathname}${window.location.search}`,
  };
}
