"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Trophy, Target, Car, CircleDot, LogOut, LayoutDashboard, Shield, Bot, CalendarDays, Medal, Zap, ChevronRight, Menu, X } from "lucide-react";

export const DISCIPLINE_META: Record<string, { label: string; color: string; icon: string }> = {
  darts: { label: "DARTS", color: "#F59E0B", icon: "🎯" },
  "sim-racing": { label: "SIM RACING", color: "#22D3EE", icon: "🏎️" },
  biliardo: { label: "BILIARDO", color: "#A3E635", icon: "🎱" },
};

export function Header() {
  const [me, setMe] = useState<{ role: string; nickname?: string } | null>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    fetch("/api/auth/me").then(r => r.ok ? r.json() : null).then(d => {
      if (d?.player) setMe({ role: d.user.role, nickname: d.player.nickname });
    }).catch(() => {});
  }, []);
  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/";
  }
  return (
    <header className="sticky top-0 z-40 border-b border-zinc-800 bg-zinc-950/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#C8FF00] font-black text-zinc-950">LC</div>
          <div>
            <div className="text-lg font-black tracking-tight text-white">LEVEL CLUB</div>
            <div className="text-[11px] font-semibold tracking-widest text-zinc-400">LA COMPETIZIONE AL CENTRO</div>
          </div>
        </Link>
        <nav className="hidden items-center gap-1 md:flex">
          <NavLink href="/classifiche">Classifiche</NavLink>
          <NavLink href="/gare">Gare</NavLink>
          <NavLink href="/challenge">Challenge</NavLink>
          <NavLink href="/achievement">Achievement</NavLink>
          <NavLink href="/level-ai">LEVEL AI</NavLink>
          {me && <NavLink href="/dashboard">Dashboard</NavLink>}
          {me?.role === "ADMIN" && <NavLink href="/admin">Admin</NavLink>}
        </nav>
        <div className="hidden items-center gap-2 md:flex">
          {me ? (
            <>
              <Link href="/profile" className="rounded-full bg-zinc-800 px-4 py-2 text-sm font-bold text-white hover:bg-zinc-700">@{me.nickname}</Link>
              <button onClick={logout} className="flex items-center gap-1 rounded-full bg-zinc-800 px-3 py-2 text-sm text-zinc-300 hover:bg-zinc-700"><LogOut size={15} /> Esci</button>
            </>
          ) : (
            <>
              <Link href="/login" className="rounded-full px-4 py-2 text-sm font-bold text-zinc-300 hover:text-white">Accedi</Link>
              <Link href="/register" className="rounded-full bg-[#C8FF00] px-4 py-2 text-sm font-black text-zinc-950 hover:bg-[#d8ff4d]">Registrati</Link>
            </>
          )}
        </div>
        <button className="rounded-lg bg-zinc-800 p-2 text-white md:hidden" onClick={() => setOpen(!open)} aria-label="Menu">{open ? <X size={20} /> : <Menu size={20} />}</button>
      </div>
      {open && (
        <div className="border-t border-zinc-800 px-4 py-3 md:hidden">
          <div className="grid gap-1">
            <MobileLink href="/classifiche" onClick={() => setOpen(false)}>Classifiche</MobileLink>
            <MobileLink href="/gare" onClick={() => setOpen(false)}>Gare</MobileLink>
            <MobileLink href="/challenge" onClick={() => setOpen(false)}>Challenge</MobileLink>
            <MobileLink href="/achievement" onClick={() => setOpen(false)}>Achievement</MobileLink>
            <MobileLink href="/level-ai" onClick={() => setOpen(false)}>LEVEL AI</MobileLink>
            {me && <MobileLink href="/dashboard" onClick={() => setOpen(false)}>Dashboard</MobileLink>}
            {me?.role === "ADMIN" && <MobileLink href="/admin" onClick={() => setOpen(false)}>Admin</MobileLink>}
            {me ? (
              <button onClick={logout} className="mt-2 rounded-lg bg-zinc-800 px-4 py-3 text-left text-sm font-bold text-white">Esci</button>
            ) : (
              <div className="mt-2 grid grid-cols-2 gap-2">
                <Link href="/login" className="rounded-lg bg-zinc-800 px-4 py-3 text-center text-sm font-bold text-white">Accedi</Link>
                <Link href="/register" className="rounded-lg bg-[#C8FF00] px-4 py-3 text-center text-sm font-black text-zinc-950">Registrati</Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  return <Link href={href} className="rounded-full px-3 py-2 text-sm font-semibold text-zinc-300 hover:bg-zinc-800 hover:text-white">{children}</Link>;
}
function MobileLink({ href, children, onClick }: { href: string; children: React.ReactNode; onClick: () => void }) {
  return <Link href={href} onClick={onClick} className="rounded-lg px-4 py-3 text-sm font-bold text-white hover:bg-zinc-800">{children}</Link>;
}

export function Footer() {
  return (
    <footer className="mt-16 border-t border-zinc-800 bg-zinc-950">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 md:grid-cols-3">
        <div>
          <div className="text-xl font-black text-white">LEVEL CLUB</div>
          <p className="mt-2 text-sm text-zinc-400">Centro sportivo dedicato alla competizione. Darts, Sim Racing e Biliardo in un&apos;unica comunità.</p>
        </div>
        <div>
          <div className="text-sm font-bold text-white">Piattaforma</div>
          <div className="mt-2 grid gap-1 text-sm text-zinc-400">
            <Link href="/classifiche" className="hover:text-white">Classifiche</Link>
            <Link href="/gare" className="hover:text-white">Gare</Link>
            <Link href="/challenge" className="hover:text-white">Challenge</Link>
            <Link href="/level-ai" className="hover:text-white">LEVEL AI</Link>
          </div>
        </div>
        <div>
          <div className="text-sm font-bold text-white">Discipline</div>
          <div className="mt-2 grid gap-1 text-sm text-zinc-400">
            <Link href="/discipline/darts" className="hover:text-white">🎯 Darts</Link>
            <Link href="/discipline/sim-racing" className="hover:text-white">🏎️ Sim Racing</Link>
            <Link href="/discipline/biliardo" className="hover:text-white">🎱 Biliardo</Link>
          </div>
        </div>
      </div>
      <div className="border-t border-zinc-800 py-4 text-center text-xs text-zinc-500">LEVEL CLUB 1.0 — La competizione al centro.</div>
    </footer>
  );
}

export function LevelBar({ pct, level, title, xp, missing }: { pct: number; level: number; title: string; xp: number; missing: number }) {
  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#C8FF00] text-xl font-black text-zinc-950">{level}</div>
          <div>
            <div className="font-black text-white">Level {level} — {title}</div>
            <div className="text-sm text-zinc-400">{xp.toLocaleString("it-IT")} XP totali</div>
          </div>
        </div>
        <div className="text-right text-sm text-zinc-400">{level >= 100 ? <span className="font-black text-[#C8FF00]">LEVEL LEGEND 👑</span> : <span>Mancano <b className="text-white">{missing.toLocaleString("it-IT")} XP</b> per il Level {level + 1}</span>}</div>
      </div>
      <div className="mt-3 h-3 overflow-hidden rounded-full bg-zinc-800">
        <div className="h-full rounded-full bg-[#C8FF00]" style={{ width: `${pct}%` }} />
      </div>
      <div className="mt-1 text-right text-xs text-zinc-500">{Math.round(pct)}% verso il prossimo Level</div>
    </div>
  );
}

export type LeaderRow = { playerId: number; nickname: string; firstName: string; lastName: string; avatarUrl: string | null; points: number; wins: number; podiums: number; racesPlayed: number; level: number; title: string; totalXp: number };

export function LeaderboardTable({ rows, highlight }: { rows: LeaderRow[]; highlight?: string }) {
  if (!rows.length) return <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-8 text-center text-zinc-400">Nessun risultato in questa stagione. Le classifiche si popolano con i risultati ufficiali delle gare.</div>;
  return (
    <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="border-b border-zinc-800 text-left text-xs uppercase tracking-wider text-zinc-500">
              <th className="px-4 py-3">Pos</th>
              <th className="px-4 py-3">Giocatore</th>
              <th className="px-4 py-3 text-right">Punti</th>
              <th className="px-4 py-3 text-right">Vittorie</th>
              <th className="px-4 py-3 text-right">Podi</th>
              <th className="px-4 py-3 text-right">Gare</th>
              <th className="px-4 py-3 text-right">Level</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.playerId} className={`border-b border-zinc-800/60 last:border-0 ${highlight === r.nickname ? "bg-[#C8FF00]/10" : i < 3 ? "bg-zinc-800/30" : ""}`}>
                <td className="px-4 py-3 font-black text-white">{i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : i + 1}</td>
                <td className="px-4 py-3">
                  <Link href={`/profile/${r.nickname}`} className="flex items-center gap-2 font-bold text-white hover:text-[#C8FF00]">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-zinc-700 text-xs font-black text-white">{r.nickname.slice(0, 2).toUpperCase()}</span>
                    @{r.nickname}
                  </Link>
                  <div className="text-xs text-zinc-500">{r.firstName} {r.lastName} · {r.title}</div>
                </td>
                <td className="px-4 py-3 text-right font-black text-[#C8FF00]">{r.points}</td>
                <td className="px-4 py-3 text-right text-zinc-300">{r.wins}</td>
                <td className="px-4 py-3 text-right text-zinc-300">{r.podiums}</td>
                <td className="px-4 py-3 text-right text-zinc-300">{r.racesPlayed}</td>
                <td className="px-4 py-3 text-right"><span className="rounded-full bg-zinc-800 px-2 py-1 text-xs font-bold text-white">{r.level}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function StatCard({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4">
      <div className="text-xs font-bold uppercase tracking-wider text-zinc-500">{label}</div>
      <div className="mt-1 text-2xl font-black text-white">{value}</div>
      {sub && <div className="text-xs text-zinc-500">{sub}</div>}
    </div>
  );
}

export function DisciplineIcon({ slug, size = 20 }: { slug: string; size?: number }) {
  if (slug === "darts") return <Target size={size} />;
  if (slug === "sim-racing") return <Car size={size} />;
  return <CircleDot size={size} />;
}

export function EmptyState({ title, text }: { title: string; text: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-zinc-700 bg-zinc-900/50 p-8 text-center">
      <div className="font-black text-white">{title}</div>
      <p className="mt-1 text-sm text-zinc-400">{text}</p>
    </div>
  );
}

export { Trophy, CalendarDays, Medal, Zap, Bot, Shield, LayoutDashboard, ChevronRight };
