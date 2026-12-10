import { describe, expect, it } from "vitest";
import { cleanSource, deviceFromUserAgent, isBot, trafficSource } from "@/lib/traffic-source";
import { initials } from "@/lib/content";

describe("traffic source", () => {
  it("prefers utm_source", () => {
    expect(trafficSource("https://www.google.com/", "Newsletter", "northvale.example")).toBe("newsletter");
  });
  it("names well-known sites", () => {
    expect(trafficSource("https://www.google.com/search?q=dentist", null, "x.example")).toBe("google");
    expect(trafficSource("https://l.facebook.com/", null, "x.example")).toBe("facebook");
    expect(trafficSource("https://t.co/abc", null, "x.example")).toBe("x");
    expect(trafficSource("https://www.upwork.com/freelancers/1", null, "x.example")).toBe("upwork");
  });
  it("treats own site and empty referrer as direct", () => {
    expect(trafficSource("", null, "northvale.example")).toBe("direct");
    expect(trafficSource("https://www.northvale.example/en", null, "northvale.example")).toBe("direct");
  });
  it("keeps other sites as their host name", () => {
    expect(trafficSource("https://blog.example.org/post", null, "x.example")).toBe("blog.example.org");
  });
  it("cleans unsafe values", () => {
    expect(cleanSource("<script>")).toBe("script");
    expect(cleanSource("")).toBe("direct");
  });
  it("detects devices and bots", () => {
    expect(deviceFromUserAgent("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0)")).toBe("mobile");
    expect(deviceFromUserAgent("Mozilla/5.0 (Windows NT 10.0; Win64; x64)")).toBe("desktop");
    expect(isBot("Googlebot/2.1")).toBe(true);
    expect(isBot("Mozilla/5.0 (Windows NT 10.0)")).toBe(false);
  });
});

describe("content helpers", () => {
  it("makes doctor initials without the title", () => {
    expect(initials("Dr. Priya Nandakumar")).toBe("PN");
    expect(initials("Anna")).toBe("A");
  });
});
