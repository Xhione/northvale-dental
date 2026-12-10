import { describe, expect, it } from "vitest";
import { rateLimit } from "@/lib/rate-limit";
import { bookingSchema } from "@/lib/validation";
import { alertText } from "@/lib/notify";
import { fill } from "@/lib/format";

describe("rateLimit", () => {
  it("allows up to the limit inside the window, then blocks, then allows again", () => {
    const key = `t-${Math.random()}`;
    expect(rateLimit(key, 2, 1000, 0).ok).toBe(true);
    expect(rateLimit(key, 2, 1000, 10).ok).toBe(true);
    const blocked = rateLimit(key, 2, 1000, 20);
    expect(blocked.ok).toBe(false);
    expect(blocked.retryAfterMs).toBe(980);
    expect(rateLimit(key, 2, 1000, 1001).ok).toBe(true);
  });
});

describe("bookingSchema", () => {
  it("accepts a valid request and turns empty optional fields into undefined", () => {
    const r = bookingSchema.parse({ name: "Ann Lee", phone: "+1 (555) 010-2000", email: "", service: "", message: "" });
    expect(r).toMatchObject({ name: "Ann Lee", email: undefined, service: undefined, locale: "en" });
  });
  it("rejects bad phones, malformed service codes and a filled honeypot", () => {
    expect(bookingSchema.safeParse({ name: "Ann", phone: "call me" }).success).toBe(false);
    expect(bookingSchema.safeParse({ name: "Ann", phone: "5550102000", service: "<b>tattoo</b>" }).success).toBe(false);
    expect(bookingSchema.safeParse({ name: "Ann", phone: "5550102000", website: "spam.example" }).success).toBe(false);
  });
});

describe("alertText", () => {
  it("builds a readable Telegram/email message with a link to the admin panel", () => {
    const text = alertText(
      { id: "abc", name: "Ann", phone: "555", email: null, service: "emergency", preferredTime: null, message: "pain", priority: "URGENT", aiSummary: "Toothache", source: "FORM" },
      "https://demo.example"
    );
    expect(text).toContain("URGENT");
    expect(text).toContain("Toothache");
    expect(text).toContain("https://demo.example/admin/leads/abc");
    expect(text).not.toContain("✉️");
  });
});

describe("fill", () => {
  it("replaces placeholders", () => expect(fill("Call {phone}", { phone: "555" })).toBe("Call 555"));
});
