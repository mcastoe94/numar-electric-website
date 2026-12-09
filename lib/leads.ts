import { COMPANY_NAME } from "@/lib/constants";
import { sanitizeAttribution, type Attribution } from "@/lib/attribution";

export const HONEYPOT_FIELD = "hp_company_website";
export const MIN_SUBMIT_MS = 2000;
export const MAX_SUBMIT_AGE_MS = 24 * 60 * 60 * 1000;

const MAX_NAME = 120;
const MAX_PHONE = 40;
const MAX_EMAIL = 254;
const MAX_SERVICE = 120;
const MAX_DETAILS = 5000;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type Lead = {
  name: string;
  phone: string;
  email: string;
  service: string;
  details: string;
  attribution: Attribution;
  submittedAt: string;
};

export type ParseLeadResult =
  | { type: "spam" }
  | { type: "error"; status: number; error: string }
  | { type: "lead"; lead: Lead };

export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function oneLine(value: string): string {
  return value.replace(/[\r\n]+/g, " ").replace(/\s+/g, " ").trim();
}

function readString(value: unknown, max: number): { ok: true; value: string } | { ok: false } {
  if (typeof value !== "string") return { ok: false };
  const trimmed = value.replace(/[\u0000]/g, "").trim();
  if (!trimmed || trimmed.length > max) return { ok: false };
  return { ok: true, value: trimmed };
}

export function checkFormTiming(startedAt: unknown, now = Date.now()): string | null {
  const parsed =
    typeof startedAt === "number"
      ? startedAt
      : typeof startedAt === "string" && /^\d+$/.test(startedAt)
        ? Number(startedAt)
        : NaN;

  if (!Number.isFinite(parsed)) {
    return "Please wait a moment and try again.";
  }

  const elapsed = now - parsed;
  if (elapsed < MIN_SUBMIT_MS) {
    return "Please wait a moment and try again.";
  }
  if (elapsed < -60_000 || elapsed > MAX_SUBMIT_AGE_MS) {
    return "This form expired. Refresh the page and try again.";
  }
  return null;
}

export function parseContactPayload(body: unknown, now = Date.now()): ParseLeadResult {
  if (!body || typeof body !== "object") {
    return { type: "error", status: 400, error: "Invalid request body." };
  }

  const record = body as Record<string, unknown>;
  const honeypot = record[HONEYPOT_FIELD];
  if (typeof honeypot === "string" && honeypot.trim()) {
    return { type: "spam" };
  }

  const timingError = checkFormTiming(record.formStartedAt, now);
  if (timingError) {
    return { type: "error", status: 400, error: timingError };
  }

  const name = readString(record.name, MAX_NAME);
  const phone = readString(record.phone, MAX_PHONE);
  const email = readString(record.email, MAX_EMAIL);
  const service = readString(record.service, MAX_SERVICE);
  const details = readString(record.details, MAX_DETAILS);

  if (!name.ok || !phone.ok || !email.ok || !service.ok || !details.ok) {
    const tooLong =
      (typeof record.name === "string" && record.name.trim().length > MAX_NAME) ||
      (typeof record.phone === "string" && record.phone.trim().length > MAX_PHONE) ||
      (typeof record.email === "string" && record.email.trim().length > MAX_EMAIL) ||
      (typeof record.service === "string" && record.service.trim().length > MAX_SERVICE) ||
      (typeof record.details === "string" && record.details.trim().length > MAX_DETAILS);
    return {
      type: "error",
      status: 400,
      error: tooLong ? "One of the fields is too long." : "Please fill out all required fields.",
    };
  }

  const phoneDigits = phone.value.replace(/\D/g, "");
  if (phoneDigits.length < 7 || phoneDigits.length > 15) {
    return { type: "error", status: 400, error: "Please enter a valid phone number." };
  }

  const emailValue = oneLine(email.value);
  if (!EMAIL_PATTERN.test(emailValue)) {
    return { type: "error", status: 400, error: "Please enter a valid email." };
  }

  const detailsValue = details.value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");

  return {
    type: "lead",
    lead: {
      name: oneLine(name.value),
      phone: oneLine(phone.value),
      email: emailValue,
      service: oneLine(service.value),
      details: detailsValue,
      attribution: sanitizeAttribution(record.attribution),
      submittedAt: new Date(now).toISOString(),
    },
  };
}

const ATTRIBUTION_ROWS: { key: keyof Attribution; label: string }[] = [
  { key: "landingPage", label: "Landing page" },
  { key: "referrer", label: "Referrer" },
  { key: "submittedPage", label: "Submitted page" },
  { key: "capturedAt", label: "First seen" },
  { key: "utm_source", label: "UTM source" },
  { key: "utm_medium", label: "UTM medium" },
  { key: "utm_campaign", label: "UTM campaign" },
  { key: "utm_term", label: "UTM term" },
  { key: "utm_content", label: "UTM content" },
  { key: "gclid", label: "gclid" },
  { key: "gbraid", label: "gbraid" },
  { key: "wbraid", label: "wbraid" },
];

function displayValue(value: string | undefined): string {
  return value?.trim() ? value : "—";
}

export function buildLeadEmail(lead: Lead): { subject: string; text: string; html: string } {
  const subject = `New quote request: ${lead.service} — ${lead.name}`.slice(0, 180);
  const text = [
    `New quote request from the ${COMPANY_NAME} website`,
    "",
    `Name: ${lead.name}`,
    `Phone: ${lead.phone}`,
    `Email: ${lead.email}`,
    `Service: ${lead.service}`,
    "",
    "Project details:",
    lead.details,
    "",
    "Attribution:",
    ...ATTRIBUTION_ROWS.map((row) => `${row.label}: ${displayValue(lead.attribution[row.key])}`),
  ].join("\n");

  const attributionHtml = ATTRIBUTION_ROWS.map(
    (row) =>
      `<li><strong>${row.label}:</strong> ${escapeHtml(displayValue(lead.attribution[row.key]))}</li>`,
  ).join("");

  const html = `
    <h2>New quote request from the ${escapeHtml(COMPANY_NAME)} website</h2>
    <p><strong>Name:</strong> ${escapeHtml(lead.name)}</p>
    <p><strong>Phone:</strong> ${escapeHtml(lead.phone)}</p>
    <p><strong>Email:</strong> ${escapeHtml(lead.email)}</p>
    <p><strong>Service:</strong> ${escapeHtml(lead.service)}</p>
    <p><strong>Project details:</strong></p>
    <p>${escapeHtml(lead.details).replaceAll("\n", "<br />")}</p>
    <h3>Attribution</h3>
    <ul>${attributionHtml}</ul>
  `;

  return { subject, text, html };
}

export function createRateLimiter(limit: number, windowMs: number) {
  const buckets = new Map<string, { count: number; resetAt: number }>();

  return function check(key: string, now = Date.now()) {
    if (buckets.size > 5000) {
      for (const [bucketKey, bucket] of buckets) {
        if (bucket.resetAt <= now) buckets.delete(bucketKey);
      }
    }

    const current = buckets.get(key);
    if (!current || current.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      return { allowed: true as const, retryAfterSec: 0 };
    }

    if (current.count >= limit) {
      return {
        allowed: false as const,
        retryAfterSec: Math.max(1, Math.ceil((current.resetAt - now) / 1000)),
      };
    }

    current.count += 1;
    return { allowed: true as const, retryAfterSec: 0 };
  };
}
