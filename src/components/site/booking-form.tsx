"use client";

import { useActionState } from "react";
import { CheckCircle2, Loader2, AlertTriangle } from "lucide-react";
import { submitBooking, type BookingState } from "@/app/(site)/[lang]/actions";
import type { Dictionary } from "@/dictionaries/en";
import { fill, cn } from "@/lib/format";
import { getTrafficSource } from "./tracker";

type Props = {
  lang: "en" | "es";
  t: Dictionary["contact"];
  services: { id: string; name: string }[];
  phone: string;
};

const field =
  "w-full rounded-xl border border-line bg-white px-4 py-3 text-[15px] text-ink shadow-[inset_0_1px_2px_rgb(13_42_47/0.04)] outline-none transition placeholder:text-ink-soft/50 focus:border-brand-500 focus:ring-4 focus:ring-brand-100";

export function BookingForm({ lang, t, services, phone }: Props) {
  const [state, action, pending] = useActionState<BookingState, FormData>(submitBooking, { status: "idle" });

  if (state.status === "success") {
    return (
      <div className="flex min-h-[420px] flex-col items-center justify-center rounded-3xl bg-white p-10 text-center shadow-soft" role="status">
        <CheckCircle2 className="size-14 text-brand-600" aria-hidden />
        <h3 className="mt-5 font-display text-2xl font-semibold">{t.successTitle}</h3>
        <p className="mt-2 max-w-sm text-ink-soft">{t.successText}</p>
        {state.urgent && (
          <p className="mt-5 flex items-start gap-2 rounded-2xl bg-coral-soft px-4 py-3 text-left text-sm text-ink">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-coral" aria-hidden />
            {fill(t.urgentText, { phone })}
          </p>
        )}
      </div>
    );
  }

  const err = state.status === "error" ? state.fieldErrors ?? {} : {};

  return (
    <form
      action={(data) => {
        data.set("source", getTrafficSource()); // where the visitor came from, for analytics
        action(data);
      }}
      className="rounded-3xl bg-white p-6 shadow-soft sm:p-8"
      noValidate
    >
      <input type="hidden" name="locale" value={lang} />
      {/* Honeypot: hidden from people, bots fill it in */}
      <div className="absolute -left-[9999px]" aria-hidden>
        <label>
          Website <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t.name} error={err.name}>
          <input name="name" required autoComplete="name" className={field} aria-invalid={!!err.name} />
        </Field>
        <Field label={t.phone} error={err.phone}>
          <input name="phone" type="tel" required autoComplete="tel" className={field} aria-invalid={!!err.phone} />
        </Field>
        <Field label={t.email} error={err.email}>
          <input name="email" type="email" autoComplete="email" className={field} aria-invalid={!!err.email} />
        </Field>
        <Field label={t.service} error={err.service}>
          <select name="service" defaultValue="" className={cn(field, "appearance-none")}>
            <option value="">{t.servicePlaceholder}</option>
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t.time} error={err.preferredTime} className="sm:col-span-2">
          <input name="preferredTime" placeholder={t.timePlaceholder} className={field} />
        </Field>
        <Field label={t.message} error={err.message} className="sm:col-span-2">
          <textarea name="message" rows={3} placeholder={t.messagePlaceholder} className={cn(field, "resize-none")} />
        </Field>
      </div>

      {state.status === "error" && !state.fieldErrors && (
        <p className="mt-4 rounded-xl bg-coral-soft px-4 py-3 text-sm" role="alert">
          {state.message ?? fill(t.error, { phone })}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-brand-800 py-3.5 font-semibold text-mist shadow-soft transition hover:bg-brand-700 disabled:opacity-70"
      >
        {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
        {pending ? t.sending : t.submit}
      </button>
      <p className="mt-3 text-center text-xs text-ink-soft/80">{t.privacy}</p>
    </form>
  );
}

function Field({ label, error, className, children }: { label: string; error?: string; className?: string; children: React.ReactNode }) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1.5 block text-sm font-semibold text-ink">{label}</span>
      {children}
      {error && <span className="mt-1 block text-xs font-medium text-coral">{error}</span>}
    </label>
  );
}
