// Turns a question into search keywords (pure functions, unit-tested).

const STOP_WORDS = new Set(
  (
    "a an and are as at be but by can could do does for from have how i if in is it its me my of on or our " +
    "please the their there this to us was we what when where which who why will with would you your " +
    "hi hello hey thanks thank much many any some about tell know want need get take offer " +
    // words that appear in almost every passage of a dental clinic and only add noise
    "dental dentist dentists clinic northvale " +
    "el la los las un una de del y o que como cuanto es en por para con mi me tu su se lo al"
  ).split(" ")
);

// "cuánto" -> "cuanto": removes accents (Unicode combining marks).
const stripAccents = (s: string) => s.normalize("NFKD").replace(/\p{M}/gu, "");

export function extractKeywords(question: string): string[] {
  const words = stripAccents(question.toLowerCase())
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .map((w) => w.replace(/^-+|-+$/g, ""))
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));
  return [...new Set(words)].slice(0, 12);
}

// How many of the keywords a passage contains (prefix match, so "whitening" also counts "whiten").
export function keywordHits(text: string, keywords: string[]): number {
  const t = stripAccents(text.toLowerCase());
  return keywords.filter((k) => t.includes(k.length > 5 ? k.slice(0, k.length - 2) : k)).length;
}
