import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { COMPANY_NAME, EMAIL, PHONE_NUMBER } from "@/lib/constants";
import { buildLeadEmail, createRateLimiter, parseContactPayload, type Lead } from "@/lib/leads";

export const runtime = "nodejs";

const limitContactRequests = createRateLimiter(5, 10 * 60 * 1000);
const WEBHOOK_TIMEOUT_MS = 8000;

type ChannelResult = { configured: false } | { configured: true; ok: boolean };

function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first.slice(0, 80);
  }
  return request.headers.get("x-real-ip")?.trim().slice(0, 80) || "unknown";
}

async function deliverWebhook(lead: Lead): Promise<ChannelResult> {
  const webhookUrl = process.env.LEAD_WEBHOOK_URL?.trim();
  if (!webhookUrl) return { configured: false };

  let url: URL;
  try {
    url = new URL(webhookUrl);
  } catch {
    console.error("Lead webhook failed: LEAD_WEBHOOK_URL is not a valid URL");
    return { configured: true, ok: false };
  }

  if (url.protocol !== "https:" && url.protocol !== "http:") {
    console.error("Lead webhook failed: LEAD_WEBHOOK_URL must use http or https");
    return { configured: true, ok: false };
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json",
  };
  const secret = process.env.LEAD_WEBHOOK_SECRET?.trim();
  if (secret) headers["X-Webhook-Secret"] = secret;

  try {
    const response = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify({
        source: "numar-electric-website",
        ...lead,
      }),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(WEBHOOK_TIMEOUT_MS),
    });
    if (!response.ok) {
      console.error(`Lead webhook failed with status ${response.status}`);
      return { configured: true, ok: false };
    }
    return { configured: true, ok: true };
  } catch (error) {
    console.error("Lead webhook error", error instanceof Error ? error.name : "unknown");
    return { configured: true, ok: false };
  }
}

async function deliverEmail(lead: Lead): Promise<ChannelResult> {
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.replace(/\s+/g, "");
  if (!smtpUser || !smtpPass) {
    console.warn("Quote email skipped: SMTP_USER or SMTP_PASS is not configured.");
    return { configured: false };
  }

  const toEmail = process.env.CONTACT_TO_EMAIL || EMAIL;
  const message = buildLeadEmail(lead);
  const transporter = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: {
      user: smtpUser,
      pass: smtpPass,
    },
  });

  try {
    await transporter.sendMail({
      from: `"${COMPANY_NAME} Website" <${smtpUser}>`,
      to: toEmail,
      replyTo: lead.email,
      subject: message.subject,
      text: message.text,
      html: message.html,
    });
    return { configured: true, ok: true };
  } catch (error) {
    console.error("SMTP error:", error);
    return { configured: true, ok: false };
  }
}

function channelSucceeded(result: ChannelResult): boolean {
  return result.configured && result.ok;
}

export async function POST(request: Request) {
  const rate = limitContactRequests(clientIp(request));
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Too many requests. Please call ${PHONE_NUMBER} or try again later.` },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } },
    );
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = parseContactPayload(payload);
  if (parsed.type === "spam") {
    return NextResponse.json({ ok: true });
  }
  if (parsed.type === "error") {
    return NextResponse.json({ error: parsed.error }, { status: parsed.status });
  }

  const webhook = await deliverWebhook(parsed.lead);
  const email = await deliverEmail(parsed.lead);

  if (channelSucceeded(webhook) || channelSucceeded(email)) {
    return NextResponse.json({ ok: true });
  }

  if (!webhook.configured && !email.configured) {
    console.error("Quote lead was not delivered: neither LEAD_WEBHOOK_URL nor SMTP is configured.");
    return NextResponse.json({ error: "Email service is not configured." }, { status: 500 });
  }

  console.error("Quote lead was not delivered: webhook and email both failed.");
  return NextResponse.json(
    { error: "Unable to send your request right now. Please try again." },
    { status: 502 },
  );
}
