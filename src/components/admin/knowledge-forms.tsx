"use client";

import { useActionState, useRef, useState } from "react";
import { FileText, Loader2, Send, Sparkles, Upload } from "lucide-react";
import { testBot, uploadKnowledge, type TestBotState, type UploadState } from "@/app/(admin)/admin/actions";
import { Card } from "./ui";
import { cn } from "@/lib/format";

const SAMPLE_FAQ = `Teeth grinding night guard
A custom night guard costs $420 and is ready in 7 days. We take a 3D scan, no messy impressions.

Do you offer Saturday emergency visits?
Yes, on Saturdays we keep two emergency slots from 9:00 to 13:00. Call ahead.

Student discount
Students with a valid ID get 10% off cleanings and whitening.`;

export function UploadForm() {
  const [state, action, pending] = useActionState<UploadState, FormData>(uploadKnowledge, {});
  const [mode, setMode] = useState<"file" | "text">("file");
  const [fileName, setFileName] = useState("");
  const [drag, setDrag] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);

  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-semibold">
          <Upload className="size-4 text-brand-700" /> Teach the assistant
        </h2>
        <div className="flex rounded-full bg-slate-100 p-0.5 text-sm">
          {(["file", "text"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={cn("rounded-full px-3 py-1 font-medium", mode === m ? "bg-white shadow-sm" : "text-ink-soft")}
            >
              {m === "file" ? "Upload file" : "Paste text"}
            </button>
          ))}
        </div>
      </div>

      <form action={action} className="mt-4 space-y-3">
        {mode === "file" ? (
          <label
            onDragOver={(e) => {
              e.preventDefault();
              setDrag(true);
            }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDrag(false);
              const f = e.dataTransfer.files?.[0];
              if (f && fileRef.current) {
                const dt = new DataTransfer();
                dt.items.add(f);
                fileRef.current.files = dt.files;
                setFileName(f.name);
              }
            }}
            className={cn(
              "flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-8 text-center transition",
              drag ? "border-brand-500 bg-brand-50" : "border-line hover:border-brand-300 hover:bg-slate-50"
            )}
          >
            <FileText className="size-8 text-brand-600" />
            <span className="mt-2 font-medium">{fileName || "Drop a PDF, TXT or MD file here"}</span>
            <span className="mt-1 text-xs text-ink-soft">or click to choose · max 2 MB · price list, FAQ, policies</span>
            <input
              ref={fileRef}
              type="file"
              name="file"
              accept=".pdf,.txt,.md,application/pdf,text/plain,text/markdown"
              className="sr-only"
              onChange={(e) => setFileName(e.target.files?.[0]?.name ?? "")}
            />
          </label>
        ) : (
          <>
            <input name="title" placeholder="Title, e.g. Extra FAQ" maxLength={80} className="w-full rounded-xl border border-line px-4 py-2.5 text-sm outline-none focus:border-brand-500" />
            <textarea
              ref={textRef}
              name="text"
              rows={7}
              placeholder={"Question or topic\nAnswer text…"}
              className="w-full resize-y rounded-xl border border-line px-4 py-3 text-sm outline-none focus:border-brand-500"
            />
            <button
              type="button"
              onClick={() => {
                if (textRef.current) textRef.current.value = SAMPLE_FAQ;
              }}
              className="text-xs font-semibold text-brand-700 hover:underline"
            >
              Insert sample FAQ
            </button>
          </>
        )}

        <button
          disabled={pending}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-brand-800 py-3 font-semibold text-mist transition hover:bg-brand-700 disabled:opacity-60"
        >
          {pending && <Loader2 className="size-4 animate-spin" />}
          {pending ? "Reading and indexing…" : "Add to knowledge base"}
        </button>
        {state.ok && <p className="rounded-xl bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">{state.ok}</p>}
        {state.error && <p className="rounded-xl bg-coral-soft px-4 py-2.5 text-sm">{state.error}</p>}
      </form>
    </Card>
  );
}

export function TestBot() {
  const [state, action, pending] = useActionState<TestBotState, FormData>(testBot, {});
  return (
    <Card className="p-5">
      <h2 className="flex items-center gap-2 font-semibold">
        <Sparkles className="size-4 text-brand-700" /> Test the assistant
      </h2>
      <p className="mt-1 text-sm text-ink-soft">Ask what a patient would ask and see which document the answer comes from.</p>
      <form action={action} className="mt-4 flex gap-2">
        <input
          name="question"
          defaultValue={state.question}
          placeholder="e.g. How much is a night guard?"
          maxLength={500}
          className="min-w-0 flex-1 rounded-full border border-line px-4 py-2.5 text-sm outline-none focus:border-brand-500"
        />
        <button disabled={pending} className="grid size-11 place-items-center rounded-full bg-brand-800 text-mist disabled:opacity-60" aria-label="Ask">
          {pending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
        </button>
      </form>
      {state.error && <p className="mt-3 text-sm text-coral">{state.error}</p>}
      {state.reply && (
        <div className="mt-4 rounded-2xl bg-slate-50 p-4">
          <p className="whitespace-pre-line text-[15px]">{state.reply}</p>
          <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs text-ink-soft">
            <span className="font-semibold">{state.ai ? "AI answer" : "Fallback answer (no AI)"}</span>
            {state.sources?.map((s, i) => (
              <span key={i} className="rounded-full bg-white px-2 py-0.5 shadow-sm">
                {s.title} / {s.heading}
              </span>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}
