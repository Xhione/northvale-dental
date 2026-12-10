import "server-only";
import { extractText, getDocumentProxy } from "unpdf";

export const MAX_UPLOAD_BYTES = 2 * 1024 * 1024; // 2 MB
export const ALLOWED_EXTENSIONS = [".pdf", ".txt", ".md"] as const;

export type ExtractedDoc = { title: string; kind: "pdf" | "text" | "markdown"; text: string; sizeBytes: number };

export async function extractFromFile(file: File): Promise<ExtractedDoc> {
  const name = file.name || "document";
  const lower = name.toLowerCase();
  const ext = ALLOWED_EXTENSIONS.find((e) => lower.endsWith(e));
  if (!ext) throw new Error("Only PDF, TXT and MD files are supported.");
  if (file.size > MAX_UPLOAD_BYTES) throw new Error("File is larger than 2 MB.");

  const title = name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").trim() || "Document";

  if (ext === ".pdf") {
    const buffer = new Uint8Array(await file.arrayBuffer());
    const pdf = await getDocumentProxy(buffer);
    const { text } = await extractText(pdf, { mergePages: true });
    const clean = String(text).trim();
    if (!clean) throw new Error("No text found in this PDF (scanned PDFs are not supported).");
    return { title, kind: "pdf", text: clean, sizeBytes: file.size };
  }

  const text = (await file.text()).trim();
  if (!text) throw new Error("The file is empty.");
  return { title, kind: ext === ".md" ? "markdown" : "text", text, sizeBytes: file.size };
}
