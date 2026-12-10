"use server";

import { headers } from "next/headers";
import { bookingSchema } from "@/lib/validation";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { createLead } from "@/lib/leads";
import { getSiteContent } from "@/lib/content";

export type BookingState =
  | { status: "idle" }
  | { status: "success"; urgent: boolean }
  | { status: "error"; message?: string; fieldErrors?: Record<string, string> };

export async function submitBooking(_prev: BookingState, formData: FormData): Promise<BookingState> {
  const ip = clientIp(await headers());
  if (!rateLimit(`booking:${ip}`, 5, 10 * 60_000).ok) {
    return { status: "error", message: "Too many requests. Please try again in a few minutes." };
  }

  const parsed = bookingSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (key === "website") return { status: "success", urgent: false }; // bot filled the honeypot: pretend success
      fieldErrors[key] ??= issue.message;
    }
    return { status: "error", fieldErrors };
  }

  try {
    const d = parsed.data;
    // Services are edited in the admin panel: ignore a code that is not on the site (old tab, forged request).
    const known = d.service && (await getSiteContent(d.locale)).services.some((s) => s.id === d.service);
    const lead = await createLead({
      source: "FORM",
      name: d.name,
      phone: d.phone,
      email: d.email,
      service: known ? d.service : undefined,
      preferredTime: d.preferredTime,
      message: d.message,
      locale: d.locale,
      trafficSource: d.source,
    });
    return { status: "success", urgent: lead.priority === "URGENT" };
  } catch (e) {
    console.error("booking failed", e);
    return { status: "error" };
  }
}
