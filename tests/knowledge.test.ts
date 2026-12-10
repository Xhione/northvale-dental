import { describe, expect, it } from "vitest";
import { chunkText, normalizeText } from "@/lib/knowledge/chunk";
import { extractKeywords } from "@/lib/knowledge/keywords";

describe("chunkText", () => {
  it("uses markdown headings and short title lines as passage headings", () => {
    const chunks = chunkText("# Prices\n\nTeeth whitening\nCosts $349 and takes 90 minutes.\n\nDo you take Cigna?\nYes, Cigna PPO.");
    expect(chunks).toEqual([
      { heading: "Teeth whitening", content: "Costs $349 and takes 90 minutes." },
      { heading: "Do you take Cigna?", content: "Yes, Cigna PPO." },
    ]);
  });

  it("splits long text into passages of at most ~900 characters", () => {
    const long = Array.from({ length: 60 }, (_, i) => `Sentence number ${i} about implants.`).join(" ");
    const chunks = chunkText(long, "Implants");
    expect(chunks.length).toBeGreaterThan(1);
    for (const c of chunks) {
      expect(c.heading).toBe("Implants");
      expect(c.content.length).toBeLessThanOrEqual(900);
    }
  });

  it("returns nothing for empty text and normalizes whitespace", () => {
    expect(chunkText("   \n\n ")).toEqual([]);
    expect(normalizeText("a\r\n\r\n\r\n\r\nb   c")).toBe("a\n\nb c");
  });
});

describe("extractKeywords", () => {
  it("drops stop words, accents and duplicates", () => {
    expect(extractKeywords("How much is the whitening? Whitening price please")).toEqual(["whitening", "price"]);
    expect(extractKeywords("¿Cuánto cuesta el blanqueamiento?")).toEqual(["cuesta", "blanqueamiento"]);
  });
});

describe("keywordHits", () => {
  it("counts keywords with simple stemming and ignores generic clinic words", async () => {
    const { keywordHits } = await import("@/lib/knowledge/keywords");
    expect(extractKeywords("Do you take Delta Dental?")).toEqual(["delta"]);
    expect(keywordHits("We accept Delta Dental PPO and Cigna", ["delta", "cigna", "aetna"])).toBe(2);
    expect(keywordHits("In-office whitening", ["whitening"])).toBe(1);
  });
});
