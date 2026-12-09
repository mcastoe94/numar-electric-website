import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { COMPANY_NAME, EMAIL, PHONE_NUMBER } from "@/lib/constants";
import { buildLeadEmail, createRateLimiter, parseContactPayload, type Lead } from "@/lib/leads";

export const runtime = "nodejs";

const limitContactRequests = createRateLimiter(5, 10 * 60 * 1000);

function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first.slice(0, 80);
  }
  return request.headers.get("x-real-ip")?.trim().slice(0, 80) || "unknown";
}

async function postLeadWebhook(lead: Lead): Promise<void> {
  const webhookUrl = process.env.LEAD_WEBHOOK_URL?.trim();
  if (!webhookUrl) return;

  let url: URL;
  try {
    url = new URL(webhookUrl);
  } catch {
    console.error("LEAD_WEBHOOK_URL is not a valid URL");
    return;
  }

  if (url.protocol !== "https:" && url.protocol !== "http:") {
    console.error("LEAD_WEBHOOK_URL must use http or https");
    return;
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
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) {
      console.error(`Lead webhook failed with status ${response.status}`);
    }
  } catch (error) {
    console.error("Lead webhook error", error instanceof Error ? error.name : "unknown");
  }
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

  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS?.replace(/\s+/g, "");
  const toEmail = process.env.CONTACT_TO_EMAIL || EMAIL;

  if (!smtpUser || !smtpPass) {
    return NextResponse.json({ error: "Email service is not configured." }, { status: 500 });
  }

  const message = buildLeadEmail(parsed.lead);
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
      replyTo: parsed.lead.email,
      subject: message.subject,
      text: message.text,
      html: message.html,
    });
  } catch (error) {
    console.error("SMTP error:", error);
    return NextResponse.json(
      { error: "Unable to send your request right now. Please try again." },
      { status: 502 },
    );
  }

  await postLeadWebhook(parsed.lead);
  return NextResponse.json({ ok: true });
}
