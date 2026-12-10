// Where a visitor came from, as one short word: "google", "facebook", "direct"...
// Pure functions, used in the browser (first visit of the session) and on the server.

const KNOWN: [RegExp, string][] = [
  [/(^|\.)google\./, "google"],
  [/(^|\.)bing\.com$/, "bing"],
  [/(^|\.)duckduckgo\.com$/, "duckduckgo"],
  [/(^|\.)(facebook\.com|fb\.com|fb\.me)$/, "facebook"],
  [/(^|\.)instagram\.com$/, "instagram"],
  [/(^|\.)(t\.co|x\.com|twitter\.com)$/, "x"],
  [/(^|\.)(linkedin\.com|lnkd\.in)$/, "linkedin"],
  [/(^|\.)yelp\./, "yelp"],
  [/(^|\.)upwork\.com$/, "upwork"],
  [/(^|\.)chatgpt\.com$|(^|\.)openai\.com$/, "chatgpt"],
];

export function cleanSource(value: string | null | undefined): string {
  const v = (value ?? "").toLowerCase().trim().replace(/[^a-z0-9._-]/g, "").slice(0, 40);
  return v || "direct";
}

// utm_source wins; otherwise the referring site; otherwise "direct".
export function trafficSource(referrer: string, utmSource: string | null, siteHost: string): string {
  if (utmSource) return cleanSource(utmSource);
  let host = "";
  try {
    host = new URL(referrer).hostname.replace(/^www\./, "");
  } catch {
    return "direct";
  }
  if (!host || host === siteHost.replace(/^www\./, "")) return "direct";
  const known = KNOWN.find(([re]) => re.test(host));
  return known ? known[1] : cleanSource(host);
}

export const deviceFromUserAgent = (ua: string) => (/mobi|android|iphone|ipod/i.test(ua) ? "mobile" : /ipad|tablet/i.test(ua) ? "tablet" : "desktop");

export const isBot = (ua: string) => !ua || /bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|curl|wget|python/i.test(ua);
