"use client";
import { useEffect, useState } from "react";

type Ach = { id: number; name: string; description: string; icon: string; conditionType: string; conditionValue: number; rewardXp: number };
type Owned = { achievementId: number; unlockedAt: string };

export default function AchievementPage() {
  const [items, setItems] = useState<Ach[]>([]);
  const [owned, setOwned] = useState<Owned[]>([]);
  useEffect(() => {
    fetch("/api/data?kind=achievements").then(r => r.json()).then(d => setItems(d.items || [])).catch(() => {});
    fetch("/api/profile").then(r => r.json()).then(d => {
      if (d.achievements) setOwned(d.achievements.map((x: { pa: Owned; ach: Ach }) => x.pa));
    }).catch(() => {});
  }, []);
  const ownedIds = new Set(owned.map(o => o.achievementId));
  return (
    <div>
      <h1 className="text-3xl font-black text-white">Achievement e riconoscimenti</h1>
      <p className="text-sm text-zinc-400">Obiettivi permanenti verificati automaticamente. Ogni riconoscimento può essere conquistato una sola volta.</p>
      <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {items.map(a => {
          const has = ownedIds.has(a.id);
          return (
            <div key={a.id} className={`rounded-2xl border p-5 ${has ? "border-[#C8FF00] bg-zinc-900" : "border-zinc-800 bg-zinc-900 opacity-70"}`}>
              <div className="text-4xl">{a.icon}</div>
              <div className="mt-2 font-black text-white">{a.name}</div>
              <div className="mt-1 text-sm text-zinc-400">{a.description}</div>
              <div className="mt-2 text-xs text-zinc-500">{a.conditionType} ≥ {a.conditionValue} · Premio: {a.rewardXp} XP</div>
              <div className="mt-2 text-sm font-bold text-[#C8FF00]">{has ? "✅ Conquistato" : "🔒 Da conquistare"}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
