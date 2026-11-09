"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Activity, Inbox, LayoutDashboard, LogOut, Map, Newspaper } from "lucide-react";
import { api } from "@/lib/client";

type Item = { href: string; label: string; icon: "dash" | "pkg" | "blog" | "inbox" | "log" };
const ICONS = { dash: LayoutDashboard, pkg: Map, blog: Newspaper, inbox: Inbox, log: Activity };

export default function AdminNav({ items, name, role }: { items: Item[]; name: string; role: string }) {
  const path = usePathname();
  const router = useRouter();
  async function out() { await api("/api/auth/logout", "POST"); router.push("/login"); router.refresh(); }
  return (
    <aside className="admin-side">
      <div className="brand mb-6 px-2">
        <div className="font-serif text-xl">Company A</div>
        <div className="text-xs text-white/50">Staff workspace</div>
      </div>
      <nav className="flex gap-1 md:block md:space-y-1" aria-label="Admin">
        {items.map((i) => {
          const Icon = ICONS[i.icon];
          const active = i.href === "/admin" ? path === "/admin" : path.startsWith(i.href);
          return <Link key={i.href} href={i.href} className="nav" aria-current={active ? "page" : undefined}><Icon size={18} aria-hidden />{i.label}</Link>;
        })}
      </nav>
      <div className="who mt-8 border-t border-white/10 px-2 pt-5 text-sm">
        <div className="font-semibold">{name}</div>
        <div className="mb-3 text-xs capitalize text-white/50">{role.toLowerCase()}</div>
        <Link href="/" target="_blank" className="mb-1 block text-white/70 hover:text-white">View website ↗</Link>
        <button onClick={out} className="flex items-center gap-2 text-white/70 hover:text-white"><LogOut size={15} aria-hidden /> Sign out</button>
      </div>
      <button onClick={out} className="nav ml-auto flex-none text-[#c8d5cc] md:hidden" aria-label="Sign out"><LogOut size={18} /></button>
    </aside>
  );
}
