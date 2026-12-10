"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, BookOpen, Inbox, LayoutDashboard, LogOut, MessagesSquare, ExternalLink, PencilRuler } from "lucide-react";
import { Logo } from "@/components/site/header";
import { cn } from "@/lib/format";

const items = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/leads", label: "Requests", icon: Inbox },
  { href: "/admin/conversations", label: "AI chats", icon: MessagesSquare },
  { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/admin/content", label: "Website content", icon: PencilRuler },
  { href: "/admin/knowledge", label: "Knowledge base", icon: BookOpen },
];

export function Sidebar({ logoutAction, user }: { logoutAction: () => Promise<void>; user?: { name: string; role: string } }) {
  const path = usePathname();
  const active = (href: string) => (href === "/admin" ? path === "/admin" : path.startsWith(href));

  return (
    <aside className="flex shrink-0 flex-col border-line bg-white lg:sticky lg:top-0 lg:h-dvh lg:w-64 lg:border-r">
      <div className="flex items-center justify-between px-5 py-5">
        <Link href="/admin">
          <Logo />
        </Link>
      </div>
      <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-1 lg:flex-col lg:pb-0" aria-label="Admin">
        {items.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-medium transition",
              active(href) ? "bg-brand-50 text-brand-800" : "text-ink-soft hover:bg-slate-50 hover:text-ink"
            )}
          >
            <Icon className="size-[18px]" aria-hidden />
            {label}
          </Link>
        ))}
        <Link href="/en" target="_blank" className="flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-medium text-ink-soft hover:bg-slate-50 lg:mt-auto">
          <ExternalLink className="size-[18px]" aria-hidden />
          View website
        </Link>
      </nav>
      <div className="hidden border-t border-line p-4 lg:block">
        {user && (
          <div className="mb-3 flex items-center gap-3">
            <span className="grid size-9 place-items-center rounded-full bg-brand-100 text-sm font-semibold text-brand-800">
              {user.name.charAt(0)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{user.name}</p>
              <p className="text-xs text-ink-soft">{user.role === "DEMO" ? "Demo access" : "Administrator"}</p>
            </div>
          </div>
        )}
        <form action={logoutAction}>
          <button className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-ink-soft hover:bg-slate-50 hover:text-ink">
            <LogOut className="size-4" aria-hidden /> Sign out
          </button>
        </form>
      </div>
    </aside>
  );
}
