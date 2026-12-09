import { SERVICE_FORM_OPTIONS, SERVICE_PAGE_HREFS } from "@/lib/constants";

export function resolveServiceOption(value: string | null | undefined): string {
  if (!value) return "";
  const normalized = value.trim().replace(/^\/+/, "");
  if (!normalized) return "";
  const lower = normalized.toLowerCase();

  const exact = SERVICE_FORM_OPTIONS.find((option) => option.toLowerCase() === lower);
  if (exact) return exact;

  for (const [label, href] of Object.entries(SERVICE_PAGE_HREFS)) {
    if (href.replace(/^\//, "").toLowerCase() !== lower) continue;
    const match = SERVICE_FORM_OPTIONS.find((option) => option === label);
    if (match) return match;
  }

  return "";
}
