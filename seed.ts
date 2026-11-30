import { db } from "@/db";
import { disciplines, levelRules, competitionPointRules, achievements, adminRoles, seasons } from "@/db/schema";
import { LEVEL_XP, DEFAULT_POINTS } from "./levels";

export async function ensureSeed() {
  // Discipline
  const disc = [
    { slug: "darts", name: "DARTS", description: "Precisione, costanza e sangue freddo. Competizioni di freccette ufficiali LEVEL CLUB.", color: "#F59E0B" },
    { slug: "sim-racing", name: "SIM RACING", description: "Velocità e strategia al volante. Gare su circuito con classifiche ufficiali.", color: "#22D3EE" },
    { slug: "biliardo", name: "BILIARDO", description: "Tattica e controllo. Tornei di biliardo con punti stagionali ufficiali.", color: "#A3E635" },
  ];
  for (const d of disc) {
    await db.insert(disciplines).values(d).onConflictDoNothing();
  }
  // Level rules
  for (let l = 1; l <= 100; l++) {
    await db.insert(levelRules).values({ level: l, xpRequired: LEVEL_XP[l] }).onConflictDoNothing();
  }
  // Points
  for (const [pos, pts] of Object.entries(DEFAULT_POINTS)) {
    await db.insert(competitionPointRules).values({ position: Number(pos), points: pts }).onConflictDoNothing();
  }
  // Admin roles
  await db.insert(adminRoles).values({ name: "ADMIN", permissions: { all: true } }).onConflictDoNothing();
  await db.insert(adminRoles).values({ name: "PLAYER", permissions: { play: true } }).onConflictDoNothing();
  // Achievements base
  const ach = [
    { slug: "prima-gara", name: "Prima Gara", description: "Disputa la prima gara ufficiale.", icon: "🎯", conditionType: "RACES", conditionValue: 1, rewardXp: 25 },
    { slug: "prima-vittoria", name: "Prima Vittoria", description: "Vinci la prima gara.", icon: "🥇", conditionType: "WINS", conditionValue: 1, rewardXp: 50 },
    { slug: "primo-podio", name: "Primo Podio", description: "Conquista il primo podio (top 3).", icon: "🏆", conditionType: "PODIUMS", conditionValue: 1, rewardXp: 40 },
    { slug: "gare-10", name: "10 Gare", description: "Disputa 10 gare ufficiali.", icon: "🔟", conditionType: "RACES", conditionValue: 10, rewardXp: 100 },
    { slug: "gare-50", name: "50 Gare", description: "Disputa 50 gare ufficiali.", icon: "⭐", conditionType: "RACES", conditionValue: 50, rewardXp: 500 },
    { slug: "tre-discipline", name: "Triple Threat", description: "Partecipa a tutte e tre le discipline.", icon: "🔱", conditionType: "DISCIPLINES", conditionValue: 3, rewardXp: 150 },
    { slug: "level-10", name: "Level 10", description: "Raggiungi il Level 10.", icon: "🚀", conditionType: "LEVEL", conditionValue: 10, rewardXp: 100 },
    { slug: "level-25", name: "Level 25", description: "Raggiungi il Level 25.", icon: "💎", conditionType: "LEVEL", conditionValue: 25, rewardXp: 250 },
    { slug: "level-50", name: "Level 50", description: "Raggiungi il Level 50.", icon: "👑", conditionType: "LEVEL", conditionValue: 50, rewardXp: 500 },
    { slug: "level-75", name: "Level 75", description: "Raggiungi il Level 75.", icon: "🌟", conditionType: "LEVEL", conditionValue: 75, rewardXp: 750 },
    { slug: "level-100", name: "LEVEL LEGEND", description: "Raggiungi il Level 100.", icon: "👑", conditionType: "LEVEL", conditionValue: 100, rewardXp: 2000 },
  ];
  for (const a of ach) {
    await db.insert(achievements).values(a).onConflictDoNothing();
  }
  // Default season if none exists
  const existing = await db.select().from(seasons).limit(1);
  if (existing.length === 0) {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end = new Date(now.getFullYear(), now.getMonth() + 6, 0, 23, 59, 59);
    await db.insert(seasons).values({
      name: `Stagione ${now.getFullYear()} S${now.getMonth() < 6 ? 1 : 2}`,
      year: now.getFullYear(),
      startDate: start,
      endDate: end,
      status: "ACTIVE",
    });
  }
}
