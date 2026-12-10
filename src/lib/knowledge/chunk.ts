// Splits a document into small passages the assistant can search and quote.
// Keeps markdown / FAQ headings so every passage knows what it is about.

export type Chunk = { heading: string; content: string };

const MAX_CHARS = 900;

export function normalizeText(raw: string): string {
  return raw
    .replace(/\r\n?/g, "\n")
    .replace(/[\t\f\v ]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function isHeading(line: string): string | null {
  const md = line.match(/^#{1,6}\s+(.+)$/);
  if (md) return md[1].trim();
  const faq = line.match(/^(?:Q:|Question:)\s*(.+)$/i);
  if (faq) return faq[1].trim();
  if (line.length <= 80 && /[?:]$/.test(line) && !/^[-*•]/.test(line)) return line.replace(/:$/, "").trim();
  return null;
}

export function chunkText(raw: string, fallbackHeading = ""): Chunk[] {
  const text = normalizeText(raw);
  if (!text) return [];

  // 1) Group paragraphs under the nearest heading.
  const sections: { heading: string; paragraphs: string[] }[] = [];
  let current = { heading: fallbackHeading, paragraphs: [] as string[] };
  for (const block of text.split(/\n\n/)) {
    const lines = block.split("\n");
    // A short first line followed by text (e.g. "Teeth whitening\nIn-office...") is a title too.
    const shortTitle =
      lines.length > 1 && lines[0].length <= 60 && !/[.!,;]$/.test(lines[0]) && !/^[-*•\d]/.test(lines[0]) ? lines[0].trim() : null;
    const heading = isHeading(lines[0]) ?? shortTitle;
    if (heading) {
      if (current.paragraphs.length) sections.push(current);
      current = { heading, paragraphs: [] };
      const rest = lines.slice(1).join("\n").trim();
      if (rest) current.paragraphs.push(rest);
    } else {
      current.paragraphs.push(block.trim());
    }
  }
  if (current.paragraphs.length) sections.push(current);

  // 2) Pack paragraphs into chunks of up to MAX_CHARS, splitting very long paragraphs by sentence.
  const chunks: Chunk[] = [];
  for (const section of sections) {
    let buffer = "";
    const flush = () => {
      if (buffer.trim()) chunks.push({ heading: section.heading, content: buffer.trim() });
      buffer = "";
    };
    for (const paragraph of section.paragraphs) {
      const pieces =
        paragraph.length > MAX_CHARS ? paragraph.match(/[^.!?]+[.!?]+["')\]]*\s*|[^.!?]+$/g) ?? [paragraph] : [paragraph];
      for (const piece of pieces) {
        if ((buffer + "\n" + piece).length > MAX_CHARS) flush();
        buffer = buffer ? `${buffer}\n${piece.trim()}` : piece.trim();
      }
    }
    flush();
  }
  return chunks;
}
