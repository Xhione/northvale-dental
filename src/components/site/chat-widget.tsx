"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { MessageCircle, Send, X, FileText, CheckCircle2, Sparkles } from "lucide-react";
import type { Dictionary } from "@/dictionaries/en";
import { fill } from "@/lib/format";
import { getTrafficSource, trackEvent } from "./tracker";

type Source = { title: string; heading: string };
type ChatMessage = { role: "user" | "assistant"; text: string; sources?: Source[]; note?: string };

const STORAGE_KEY = "northvale-chat";
export const OPEN_CHAT_EVENT = "northvale:open-chat";

export function ChatWidget({ lang, t, phone }: { lang: "en" | "es"; t: Dictionary["chat"]; phone: string }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const conversationId = useRef<string | undefined>(undefined);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const restored = useRef(false);

  // Opens the chat; the first time, restores the conversation saved before a page reload.
  const openChat = useCallback(() => {
    if (!restored.current) {
      restored.current = true;
      try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
        if (saved?.lang === lang && Array.isArray(saved.messages)) {
          conversationId.current = saved.conversationId;
          setMessages(saved.messages);
        }
      } catch {
        /* ignore broken storage */
      }
    }
    setOpen(true);
    trackEvent("chat_open", lang);
  }, [lang]);

  useEffect(() => {
    window.addEventListener(OPEN_CHAT_EVENT, openChat);
    return () => window.removeEventListener(OPEN_CHAT_EVENT, openChat);
  }, [openChat]);

  useEffect(() => {
    if (messages.length) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ lang, conversationId: conversationId.current, messages: messages.slice(-30) }));
    }
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, busy, lang]);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 250);
  }, [open]);

  async function send(text: string) {
    const message = text.trim();
    if (!message || busy) return;
    setInput("");
    setMessages((m) => [...m, { role: "user", text: message }]);
    setBusy(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ message, locale: lang, conversationId: conversationId.current, source: getTrafficSource() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "error");
      conversationId.current = data.conversationId;
      setMessages((m) => [
        ...m,
        { role: "assistant", text: data.reply, sources: data.sources, note: data.leadCreated ? t.leadSaved : undefined },
      ]);
    } catch (e) {
      const msg = e instanceof Error && e.message !== "error" ? e.message : fill(t.error, { phone });
      setMessages((m) => [...m, { role: "assistant", text: msg }]);
    } finally {
      setBusy(false);
    }
  }

  function reset() {
    conversationId.current = undefined;
    setMessages([]);
    localStorage.removeItem(STORAGE_KEY);
  }

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.section
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.97 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-x-3 bottom-3 z-50 flex h-[min(640px,calc(100dvh-24px))] flex-col overflow-hidden rounded-3xl bg-white shadow-lift sm:inset-x-auto sm:right-6 sm:bottom-24 sm:w-[400px]"
            aria-label={t.title}
          >
            <header className="flex items-center gap-3 bg-brand-900 px-5 py-4 text-mist">
              <span className="relative grid size-10 place-items-center rounded-full bg-brand-700">
                <Sparkles className="size-5" aria-hidden />
                <span className="absolute right-0 bottom-0 size-2.5 rounded-full border-2 border-brand-900 bg-emerald-400" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold leading-tight">{t.title}</p>
                <p className="text-xs text-mist/70">{t.subtitle}</p>
              </div>
              {messages.length > 0 && (
                <button onClick={reset} className="rounded-full px-2 py-1 text-xs text-mist/70 hover:bg-white/10 hover:text-mist">
                  {lang === "es" ? "Nuevo" : "New chat"}
                </button>
              )}
              <button onClick={() => setOpen(false)} className="rounded-full p-1.5 hover:bg-white/10" aria-label={t.close}>
                <X className="size-5" />
              </button>
            </header>

            <div
              ref={listRef}
              className="flex-1 space-y-3 overflow-y-auto overscroll-contain bg-brand-50/60 px-4 py-5 [scrollbar-color:var(--color-brand-100)_transparent] [scrollbar-width:thin]"
              aria-live="polite"
            >
              <Bubble role="assistant" text={t.greeting} />
              {messages.length === 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {t.quick.map((q) => (
                    <button
                      key={q}
                      onClick={() => send(q)}
                      className="rounded-full border border-brand-100 bg-white px-3.5 py-2 text-sm font-medium text-brand-800 transition hover:border-brand-500"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              )}
              {messages.map((m, i) => (
                <div key={i}>
                  <Bubble role={m.role} text={m.text} />
                  {m.sources && m.sources.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5 pl-1">
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-ink-soft/70">{t.sources}:</span>
                      {m.sources.map((s, j) => (
                        <span key={j} className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[11px] text-ink-soft shadow-sm">
                          <FileText className="size-3" aria-hidden />
                          {s.heading || s.title}
                        </span>
                      ))}
                    </div>
                  )}
                  {m.note && (
                    <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 className="size-3.5" aria-hidden />
                      {m.note}
                    </p>
                  )}
                </div>
              ))}
              {busy && (
                <div className="flex w-16 items-center justify-center gap-1 rounded-2xl rounded-bl-md bg-white px-4 py-3 shadow-sm" aria-label="typing">
                  {[0, 1, 2].map((d) => (
                    <span key={d} className="size-1.5 animate-bounce rounded-full bg-brand-500" style={{ animationDelay: `${d * 120}ms` }} />
                  ))}
                </div>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                send(input);
              }}
              className="border-t border-line bg-white p-3"
            >
              <div className="flex items-center gap-2 rounded-full border border-line bg-mist/60 py-1.5 pr-1.5 pl-4 transition focus-within:border-brand-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-brand-500/15">
                <input
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={t.placeholder}
                  maxLength={800}
                  className="min-w-0 flex-1 bg-transparent text-[15px] outline-none focus-visible:outline-none placeholder:text-ink-soft/50"
                  aria-label={t.placeholder}
                />
                <button
                  type="submit"
                  disabled={busy || !input.trim()}
                  className="grid size-9 place-items-center rounded-full bg-brand-800 text-mist transition hover:bg-brand-700 disabled:opacity-40"
                  aria-label={t.send}
                >
                  <Send className="size-4" />
                </button>
              </div>
              <p className="mt-2 text-center text-[11px] text-ink-soft/70">{t.demo}</p>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      <button
        onClick={() => (open ? setOpen(false) : openChat())}
        className="fixed right-4 bottom-4 z-50 flex items-center gap-2 rounded-full bg-brand-800 py-3.5 pr-5 pl-4 font-semibold text-mist shadow-lift transition hover:bg-brand-700 sm:right-6 sm:bottom-6"
        aria-expanded={open}
        aria-label={open ? t.close : t.open}
      >
        {open ? <X className="size-5" /> : <MessageCircle className="size-5" />}
        <span className={open ? "hidden sm:inline" : ""}>{open ? t.close : t.open}</span>
        {!open && <span className="absolute -top-0.5 -right-0.5 size-3 animate-pulse-dot rounded-full bg-coral" aria-hidden />}
      </button>
    </>
  );
}

function Bubble({ role, text }: { role: "user" | "assistant"; text: string }) {
  const mine = role === "user";
  return (
    <div className={mine ? "flex justify-end" : "flex justify-start"}>
      <p
        className={
          mine
            ? "max-w-[85%] whitespace-pre-line rounded-2xl rounded-br-md bg-brand-800 px-4 py-2.5 text-[15px] text-mist selection:bg-white selection:text-brand-900"
            : "max-w-[85%] whitespace-pre-line rounded-2xl rounded-bl-md bg-white px-4 py-2.5 text-[15px] text-ink shadow-sm"
        }
      >
        {text}
      </p>
    </div>
  );
}

export function OpenChatButton({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <button type="button" className={className} onClick={() => window.dispatchEvent(new Event(OPEN_CHAT_EVENT))}>
      {children}
    </button>
  );
}
