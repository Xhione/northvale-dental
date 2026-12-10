import type { Metadata } from "next";
import Link from "next/link";
import { demoEnabled } from "@/auth";
import { Logo } from "@/components/site/header";
import { LoginForm } from "@/components/admin/login-form";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <main className="grid min-h-dvh lg:grid-cols-2">
      <div className="flex flex-col justify-between bg-brand-900 p-10 text-mist max-lg:hidden">
        <Logo light />
        <div>
          <p className="font-display text-4xl leading-tight font-semibold">
            Every request sorted by AI.
            <br />
            Urgent patients first.
          </p>
          <ul className="mt-8 space-y-3 text-mist/80">
            <li>• Lead inbox with AI priority and summary</li>
            <li>• Suggested replies for the front desk</li>
            <li>• Upload a PDF and the chat assistant learns it</li>
            <li>• Telegram and email alerts for new requests</li>
          </ul>
        </div>
        <p className="text-xs text-mist/50">Demo project for a fictional clinic.</p>
      </div>

      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <div className="lg:hidden">
            <Logo />
          </div>
          <h1 className="mt-8 font-display text-3xl font-semibold lg:mt-0">Front desk sign in</h1>
          <p className="mt-2 text-ink-soft">Manage requests, chats and the assistant&apos;s knowledge.</p>
          <LoginForm demo={demoEnabled()} />
          <Link href="/en" className="mt-8 block text-center text-sm text-ink-soft hover:text-brand-700">
            ← Back to the website
          </Link>
        </div>
      </div>
    </main>
  );
}
