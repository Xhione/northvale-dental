"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Loader2, PlayCircle } from "lucide-react";
import { login, demoLogin, type LoginState } from "@/app/(admin)/admin/actions";

const input =
  "w-full rounded-xl border border-line bg-white px-4 py-3 text-[15px] outline-none transition focus:border-brand-500 focus:ring-4 focus:ring-brand-100";

export function LoginForm({ demo }: { demo: boolean }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {});

  return (
    <div className="mt-8">
      {demo && (
        <>
          <form action={demoLogin}>
            <DemoButton />
          </form>
          <p className="mt-2 text-center text-xs text-ink-soft">No password needed. Sample data only.</p>
          <div className="my-7 flex items-center gap-3 text-xs font-semibold uppercase tracking-wider text-ink-soft/60">
            <span className="h-px flex-1 bg-line" /> or admin login <span className="h-px flex-1 bg-line" />
          </div>
        </>
      )}

      <form action={action} className="space-y-4">
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold">Email</span>
          <input name="email" type="email" required autoComplete="username" className={input} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold">Password</span>
          <input name="password" type="password" required autoComplete="current-password" className={input} />
        </label>
        {state.error && (
          <p className="rounded-xl bg-coral-soft px-4 py-2.5 text-sm" role="alert">
            {state.error}
          </p>
        )}
        <button
          disabled={pending}
          className="flex w-full items-center justify-center gap-2 rounded-full border border-ink/15 bg-white py-3 font-semibold transition hover:border-brand-600 disabled:opacity-60"
        >
          {pending && <Loader2 className="size-4 animate-spin" />}
          Sign in
        </button>
      </form>
    </div>
  );
}

function DemoButton() {
  const { pending } = useFormStatus();
  return (
    <button
      disabled={pending}
      className="flex w-full items-center justify-center gap-2 rounded-full bg-brand-800 py-3.5 font-semibold text-mist shadow-soft transition hover:bg-brand-700 disabled:opacity-70"
    >
      {pending ? <Loader2 className="size-5 animate-spin" /> : <PlayCircle className="size-5" />}
      Try the live demo
    </button>
  );
}
