"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { AuthError } from "next-auth";
import { z } from "zod";
import { signIn, signOut, demoEnabled } from "@/auth";
import { requireViewer } from "@/lib/admin";
import { db } from "@/lib/db";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { chunkText } from "@/lib/knowledge/chunk";
import { extractFromFile } from "@/lib/knowledge/extract";
import { searchKnowledge } from "@/lib/knowledge/search";
import { answerPatient } from "@/lib/ai/assistant";

// ---------- auth ----------

export type LoginState = { error?: string };

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const ip = clientIp(await headers());
  if (!rateLimit(`login:${ip}`, 8, 15 * 60_000).ok) return { error: "Too many attempts. Try again in 15 minutes." };
  try {
    await signIn("credentials", {
      email: String(formData.get("email") ?? ""),
      password: String(formData.get("password") ?? ""),
      redirectTo: "/admin",
    });
    return {};
  } catch (e) {
    if (e instanceof AuthError) return { error: "Wrong email or password." };
    throw e; // the successful sign-in "throws" a redirect
  }
}

export async function demoLogin() {
  if (!demoEnabled()) redirect("/admin/login");
  await signIn("demo", { redirectTo: "/admin" });
}

export async function logout() {
  await signOut({ redirectTo: "/admin/login" });
}


// ---------- leads ----------

const statusSchema = z.object({
  id: z.string().min(1).max(40),
  status: z.enum(["NEW", "CONTACTED", "BOOKED", "CLOSED"]),
});

export async function updateLeadStatus(formData: FormData) {
  await requireViewer();
  const parsed = statusSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;
  await db.lead.update({ where: { id: parsed.data.id }, data: { status: parsed.data.status } });
  revalidatePath("/admin", "layout");
}

const prioritySchema = z.object({
  id: z.string().min(1).max(40),
  priority: z.enum(["URGENT", "NORMAL", "LOW", "SPAM"]),
});

export async function updateLeadPriority(formData: FormData) {
  await requireViewer();
  const parsed = prioritySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;
  await db.lead.update({ where: { id: parsed.data.id }, data: { priority: parsed.data.priority } });
  revalidatePath("/admin", "layout");
}

// ---------- knowledge base ----------

const MAX_DEMO_DOCS = 8;

export type UploadState = { ok?: string; error?: string };

export async function uploadKnowledge(_prev: UploadState, formData: FormData): Promise<UploadState> {
  const viewer = await requireViewer();
  if (!rateLimit(`upload:${viewer.id}`, 10, 10 * 60_000).ok) return { error: "Too many uploads. Wait a few minutes." };

  const custom = await db.knowledgeDoc.count({ where: { isBuiltIn: false } });
  if (viewer.role === "DEMO" && custom >= MAX_DEMO_DOCS) {
    return { error: `Demo limit: ${MAX_DEMO_DOCS} uploaded documents. Delete one first.` };
  }

  try {
    const file = formData.get("file");
    const pasted = String(formData.get("text") ?? "").trim();
    let doc: { title: string; kind: string; text: string; sizeBytes: number };

    if (file instanceof File && file.size > 0) {
      doc = await extractFromFile(file);
    } else if (pasted) {
      if (pasted.length > 20_000) return { error: "Text is too long (max 20,000 characters)." };
      const title = String(formData.get("title") ?? "").trim().slice(0, 80) || "Pasted FAQ";
      doc = { title, kind: "faq", text: pasted, sizeBytes: Buffer.byteLength(pasted) };
    } else {
      return { error: "Choose a file or paste some text." };
    }

    const chunks = chunkText(doc.text, doc.title).slice(0, 200);
    if (!chunks.length) return { error: "No readable text found." };

    await db.knowledgeDoc.create({
      data: {
        title: doc.title,
        kind: doc.kind,
        sizeBytes: doc.sizeBytes,
        uploadedBy: viewer.email,
        chunks: { create: chunks.map((c, i) => ({ position: i, heading: c.heading, content: c.content })) },
      },
    });
    revalidatePath("/admin", "layout");
    return { ok: `“${doc.title}” added: ${chunks.length} passages. The assistant can use it right away.` };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Upload failed." };
  }
}

export async function deleteKnowledge(formData: FormData) {
  await requireViewer();
  const id = z.string().min(1).max(40).safeParse(formData.get("id"));
  if (!id.success) return;
  // Built-in documents stay, so the public demo always works.
  await db.knowledgeDoc.deleteMany({ where: { id: id.data, isBuiltIn: false } });
  revalidatePath("/admin", "layout");
}

export type TestBotState = { question?: string; reply?: string; sources?: { title: string; heading: string }[]; ai?: boolean; error?: string };

export async function testBot(_prev: TestBotState, formData: FormData): Promise<TestBotState> {
  const viewer = await requireViewer();
  if (!rateLimit(`testbot:${viewer.id}`, 20, 60_000).ok) return { error: "Too many questions. Wait a minute." };
  const question = String(formData.get("question") ?? "").trim().slice(0, 500);
  if (!question) return { error: "Type a question." };
  const passages = await searchKnowledge(question);
  const answer = await answerPatient([{ role: "user", text: question }], passages, "en");
  return {
    question,
    reply: answer.reply,
    ai: answer.aiStatus === "ok",
    sources: answer.used_sources.map((n) => ({ title: passages[n - 1].docTitle, heading: passages[n - 1].heading })),
  };
}
