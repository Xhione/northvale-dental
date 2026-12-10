import { describe, expect, it } from "vitest";
import { AiError, parseGeminiResponse } from "@/lib/ai/gemini";
import { detectIntent, fallbackAnswer } from "@/lib/ai/fallback";
import { mergePriority, triageByRules } from "@/lib/ai/triage-rules";

const ok = (obj: unknown) => ({
  candidates: [{ finishReason: "STOP", content: { parts: [{ text: "thinking…", thought: true }, { text: JSON.stringify(obj) }] } }],
});

describe("parseGeminiResponse", () => {
  it("returns the JSON answer and skips thought parts", () => {
    expect(parseGeminiResponse(200, ok({ reply: "Hi" }))).toEqual({ reply: "Hi" });
  });
  it("throws AiError on API errors, blocks, cut-off answers and bad JSON", () => {
    expect(() => parseGeminiResponse(429, { error: { status: "RESOURCE_EXHAUSTED", message: "quota" } })).toThrow(AiError);
    expect(() => parseGeminiResponse(200, { promptFeedback: { blockReason: "SAFETY" } })).toThrow(/blocked/);
    expect(() => parseGeminiResponse(200, { candidates: [{ finishReason: "MAX_TOKENS", content: { parts: [{ text: "{" }] } }] })).toThrow(/MAX_TOKENS/);
    expect(() => parseGeminiResponse(200, { candidates: [{ finishReason: "STOP", content: { parts: [{ text: "not json" }] } }] })).toThrow(/JSON/);
    expect(() => parseGeminiResponse(500, null)).toThrow(AiError);
  });
});

describe("fallback assistant", () => {
  it("detects emergencies and bookings in English and Spanish", () => {
    expect(detectIntent("My tooth hurts a lot")).toBe("emergency");
    expect(detectIntent("Me duele una muela")).toBe("emergency");
    expect(detectIntent("Can I book a cleaning?")).toBe("booking");
    expect(detectIntent("Do you take Cigna?")).toBe("question");
  });
  it("answers from the best passage and cites it", () => {
    const a = fallbackAnswer("whitening price", [{ heading: "Teeth whitening", content: "It costs $349." }], "en");
    expect(a.reply).toContain("$349");
    expect(a.used_sources).toEqual([1]);
  });
  it("picks up a phone number from the message", () => {
    expect(fallbackAnswer("call me at +1 555 123 4567", [], "en").lead.phone).toBe("+1 555 123 4567");
  });
});

describe("triageByRules", () => {
  it("marks pain as URGENT, ads as SPAM and plain requests as NORMAL/LOW", () => {
    expect(triageByRules({ name: "Ann", message: "Broken tooth, it hurts" }).priority).toBe("URGENT");
    expect(triageByRules({ name: "SEO Pro", message: "We will rank your site, visit https://x.example" }).priority).toBe("SPAM");
    expect(triageByRules({ name: "Bob", message: "Cleaning please", service: "checkup" }).priority).toBe("NORMAL");
    expect(triageByRules({ name: "Eve", message: "Just a question about prices" }).priority).toBe("LOW");
  });
  it("writes the suggested reply in the patient's language", () => {
    expect(triageByRules({ name: "Ana López", message: "Quiero una limpieza", service: "checkup", locale: "es" }).suggested_reply).toMatch(/^Hola Ana/);
  });
});

describe("gemini model fallback", () => {
  it("puts the main model first, then unique fallbacks", async () => {
    const { modelChain } = await import("@/lib/ai/gemini");
    expect(modelChain({ GEMINI_MODEL: "a", GEMINI_FALLBACK_MODELS: "b, a ,c" })).toEqual(["a", "b", "c"]);
    expect(modelChain({ GEMINI_FALLBACK_MODELS: "" })).toEqual(["gemini-3.8-flash"]);
  });

  it("marks overload errors as retryable, others not", async () => {
    const run = (status: number) => {
      try {
        parseGeminiResponse(status, { error: { status: "X", message: "m" } });
      } catch (e) {
        return (e as AiError).retryable;
      }
    };
    expect(run(503)).toBe(true);
    expect(run(429)).toBe(true);
    expect(run(400)).toBe(false);
  });
});

describe("mergePriority", () => {
  it("never lets the AI downgrade an urgent request, except to spam", () => {
    expect(mergePriority("URGENT", "NORMAL")).toBe("URGENT");
    expect(mergePriority("URGENT", "LOW")).toBe("URGENT");
    expect(mergePriority("URGENT", "SPAM")).toBe("SPAM");
  });
  it("otherwise trusts the AI", () => {
    expect(mergePriority("LOW", "URGENT")).toBe("URGENT");
    expect(mergePriority("NORMAL", "LOW")).toBe("LOW");
    expect(mergePriority("SPAM", "NORMAL")).toBe("NORMAL");
  });
});

describe("fallback uses the live price list", () => {
  const services = [{ id: "whitening", name: "Teeth whitening", text: "In-office whitening.", price: "$299", duration: "90 min" }];
  it("answers price questions from the admin price list, not old documents", () => {
    const a = fallbackAnswer("How much is teeth whitening?", [{ heading: "Whitening", content: "It costs $349." }], "en", services);
    expect(a.reply).toContain("$299");
    expect(a.reply).not.toContain("$349");
    expect(a.lead.service).toBe("whitening");
  });
  it("leaves other questions to the documents", () => {
    const a = fallbackAnswer("Is whitening safe in pregnancy?", [{ heading: "Whitening", content: "Not recommended during pregnancy." }], "en", services);
    expect(a.reply).toContain("pregnancy");
  });
});
