import { db } from "@/db";
import { seasons, competitionPointRules, levelRules, challenges, achievements, auditLogs, players, users, xpTransactions, disciplines } from "@/db/schema";
import { eq, desc, sql } from "drizzle-orm";
import { getSession } from "@/lib/auth";
import { audit, awardXp, recalcPlayerLevel } from "@/lib/game";
import { LEVEL_XP, DEFAULT_POINTS } from "@/lib/levels";
import { ensureSeed } from "@/lib/seed";

async function guard() {
  const s = await getSession();
  if (!s || s.role !== "ADMIN") return null;
  return s;
}

export async function GET(req: Request) {
  await ensureSeed();
  const session = await guard();
  if (!session) return Response.json({ error: "Accesso riservato all'ADMIN" }, { status: 403 });
  const url = new URL(req.url);
  const kind = url.searchParams.get("kind");
  if (kind === "seasons") return Response.json({ items: await db.select().from(seasons).orderBy(desc(seasons.startDate)) });
  if (kind === "points") return Response.json({ items: await db.select().from(competitionPointRules).orderBy(competitionPointRules.position) });
  if (kind === "levels") return Response.json({ items: await db.select().from(levelRules).orderBy(levelRules.level) });
  if (kind === "challenges") return Response.json({ items: await db.select().from(challenges).orderBy(desc(challenges.createdAt)) });
  if (kind === "achievements") return Response.json({ items: await db.select().from(achievements) });
  if (kind === "audit") return Response.json({ items: await db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(200) });
  if (kind === "players") {
    const items = await db.select({ player: players, user: users }).from(players).innerJoin(users, eq(players.userId, users.id)).orderBy(desc(players.totalXp));
    return Response.json({ items });
  }
  if (kind === "xp") return Response.json({ items: await db.select().from(xpTransactions).orderBy(desc(xpTransactions.createdAt)).limit(200) });
  if (kind === "disciplines") return Response.json({ items: await db.select().from(disciplines) });
  // dashboard stats
  const [pc] = await db.select({ c: sql<number>`count(*)::int` }).from(players);
  const [rc] = await db.select({ c: sql<number>`count(*)::int` }).from((await import("@/db/schema")).races);
  const [ac] = await db.select({ c: sql<number>`count(*)::int` }).from(auditLogs);
  return Response.json({ players: pc.c, races: rc.c, audits: ac.c });
}

export async function POST(req: Request) {
  await ensureSeed();
  const session = await guard();
  if (!session) return Response.json({ error: "Accesso riservato all'ADMIN" }, { status: 403 });
  const body = await req.json().catch(() => ({}));
  const { kind } = body;

  if (kind === "season") {
    const { name, year, startDate, endDate, status } = body;
    if (!name?.trim() || !year || !startDate || !endDate) return Response.json({ error: "Campi stagione incompleti." }, { status: 400 });
    if (status === "ACTIVE") {
      await db.update(seasons).set({ status: "CONCLUDED" }).where(eq(seasons.status, "ACTIVE"));
    }
    const [s] = await db.insert(seasons).values({ name: name.trim(), year: Number(year), startDate: new Date(startDate), endDate: new Date(endDate), status: status || "SCHEDULED" }).returning();
    await audit(session.userId, "CREATE_SEASON", "season", s.id, { name: s.name });
    return Response.json({ ok: true, item: s }, { status: 201 });
  }

  if (kind === "points") {
    const { position, points } = body;
    if (!position || points === undefined) return Response.json({ error: "Posizione e punti obbligatori." }, { status: 400 });
    await db.insert(competitionPointRules).values({ position: Number(position), points: Number(points) }).onConflictDoUpdate({ target: competitionPointRules.position, set: { points: Number(points) } });
    await audit(session.userId, "UPDATE_POINTS_RULE", "competition_point_rules", Number(position), { points: Number(points) });
    return Response.json({ ok: true });
  }

  if (kind === "points-reset") {
    for (const [pos, pts] of Object.entries(DEFAULT_POINTS)) {
      await db.insert(competitionPointRules).values({ position: Number(pos), points: pts }).onConflictDoUpdate({ target: competitionPointRules.position, set: { points: pts } });
    }
    await audit(session.userId, "RESET_POINTS_RULES", "competition_point_rules", null, {});
    return Response.json({ ok: true });
  }

  if (kind === "level") {
    const { level, xpRequired } = body;
    if (!level || xpRequired === undefined) return Response.json({ error: "Livello e XP obbligatori." }, { status: 400 });
    await db.insert(levelRules).values({ level: Number(level), xpRequired: Number(xpRequired) }).onConflictDoUpdate({ target: levelRules.level, set: { xpRequired: Number(xpRequired) } });
    await audit(session.userId, "UPDATE_LEVEL_RULE", "level_rules", Number(level), { xpRequired: Number(xpRequired) });
    return Response.json({ ok: true });
  }

  if (kind === "challenge") {
    const { title, description, type, targetValue, disciplineId, rewardXp, deadline, isActive } = body;
    if (!title?.trim() || !description?.trim()) return Response.json({ error: "Titolo e descrizione obbligatori." }, { status: 400 });
    const [c] = await db.insert(challenges).values({
      title: title.trim(), description: description.trim(), type: type || "PARTICIPATION",
      targetValue: Number(targetValue || 1), disciplineId: disciplineId ? Number(disciplineId) : null,
      rewardXp: Number(rewardXp || 50), deadline: deadline ? new Date(deadline) : null, isActive: isActive !== false,
    }).returning();
    await audit(session.userId, "CREATE_CHALLENGE", "challenge", c.id, { title: c.title });
    return Response.json({ ok: true, item: c }, { status: 201 });
  }

  if (kind === "challenge-toggle") {
    const { id, isActive } = body;
    await db.update(challenges).set({ isActive: !!isActive, updatedAt: new Date() }).where(eq(challenges.id, Number(id)));
    await audit(session.userId, "TOGGLE_CHALLENGE", "challenge", Number(id), { isActive: !!isActive });
    return Response.json({ ok: true });
  }

  if (kind === "achievement") {
    const { slug, name, description, icon, conditionType, conditionValue, rewardXp } = body;
    if (!slug?.trim() || !name?.trim() || !description?.trim()) return Response.json({ error: "Campi achievement incompleti." }, { status: 400 });
    const [a] = await db.insert(achievements).values({ slug: slug.trim(), name: name.trim(), description: description.trim(), icon: icon || "🏆", conditionType: conditionType || "RACES", conditionValue: Number(conditionValue || 1), rewardXp: Number(rewardXp || 0) }).returning();
    await audit(session.userId, "CREATE_ACHIEVEMENT", "achievement", a.id, { name: a.name });
    return Response.json({ ok: true, item: a }, { status: 201 });
  }

  if (kind === "xp-adjust") {
    const { playerId, amount, description } = body;
    if (!playerId || !amount || !description?.trim()) return Response.json({ error: "Giocatore, importo e motivazione obbligatori." }, { status: 400 });
    const amt = Number(amount);
    if (Number.isNaN(amt) || amt === 0) return Response.json({ error: "Importo XP non valido." }, { status: 400 });
    await awardXp({ playerId: Number(playerId), amount: amt, reason: "ADMIN_ADJUSTMENT", description: description.trim(), adminId: session.userId });
    await recalcPlayerLevel(Number(playerId));
    await audit(session.userId, "XP_ADJUSTMENT", "player", Number(playerId), { amount: amt, description: description.trim() });
    return Response.json({ ok: true });
  }

  if (kind === "season-activate") {
    const { id } = body;
    await db.update(seasons).set({ status: "CONCLUDED" }).where(eq(seasons.status, "ACTIVE"));
    await db.update(seasons).set({ status: "ACTIVE" }).where(eq(seasons.id, Number(id)));
    await audit(session.userId, "ACTIVATE_SEASON", "season", Number(id), {});
    return Response.json({ ok: true });
  }

  if (kind === "season-update") {
    const { id, name, year, startDate, endDate, status } = body;
    if (status === "ACTIVE") await db.update(seasons).set({ status: "CONCLUDED" }).where(eq(seasons.status, "ACTIVE"));
    const [s] = await db.update(seasons).set({ name: name?.trim(), year: Number(year), startDate: new Date(startDate), endDate: new Date(endDate), status, updatedAt: new Date() }).where(eq(seasons.id, Number(id))).returning();
    await audit(session.userId, "UPDATE_SEASON", "season", Number(id), { name });
    return Response.json({ ok: true, item: s });
  }

  if (kind === "discipline") {
    const { slug, name, description, color } = body;
    if (!slug?.trim() || !name?.trim()) return Response.json({ error: "Slug e nome disciplina obbligatori." }, { status: 400 });
    const cleanSlug = slug.trim().toLowerCase().replace(/\s+/g, "-");
    if (!/^[a-z0-9-]{2,60}$/.test(cleanSlug)) return Response.json({ error: "Slug non valido (lettere, numeri, trattini)." }, { status: 400 });
    const [d] = await db.insert(disciplines).values({ slug: cleanSlug, name: name.trim(), description: description || null, color: color || "#C8FF00" }).returning();
    await audit(session.userId, "CREATE_DISCIPLINE", "discipline", d.id, { name: d.name });
    return Response.json({ ok: true, item: d }, { status: 201 });
  }

  if (kind === "discipline-update") {
    const { id, name, description, color } = body;
    if (!id || !name?.trim()) return Response.json({ error: "ID e nome obbligatori." }, { status: 400 });
    const [d] = await db.update(disciplines).set({ name: name.trim(), description: description || null, color: color || "#C8FF00" }).where(eq(disciplines.id, Number(id))).returning();
    await audit(session.userId, "UPDATE_DISCIPLINE", "discipline", Number(id), { name: d.name });
    return Response.json({ ok: true, item: d });
  }

  if (kind === "player-update") {
    const { id, firstName, lastName, nickname, bio } = body;
    if (!id) return Response.json({ error: "ID giocatore obbligatorio." }, { status: 400 });
    if (nickname?.trim()) {
      if (!/^[a-zA-Z0-9_]{3,30}$/.test(nickname.trim())) return Response.json({ error: "Nickname non valido." }, { status: 400 });
      const [ex] = await db.select().from(players).where(eq(players.nickname, nickname.trim())).limit(1);
      if (ex && ex.id !== Number(id)) return Response.json({ error: "Nickname già in uso." }, { status: 409 });
    }
    const updates: Record<string, unknown> = { updatedAt: new Date() };
    if (firstName?.trim()) updates.firstName = firstName.trim();
    if (lastName?.trim()) updates.lastName = lastName.trim();
    if (nickname?.trim()) updates.nickname = nickname.trim();
    if (bio !== undefined) updates.bio = bio || null;
    const [p] = await db.update(players).set(updates).where(eq(players.id, Number(id))).returning();
    await audit(session.userId, "UPDATE_PLAYER_PROFILE", "player", Number(id), updates);
    return Response.json({ ok: true, item: p });
  }

  return Response.json({ error: "Operazione non riconosciuta." }, { status: 400 });
}

export async function DELETE(req: Request) {
  const session = await guard();
  if (!session) return Response.json({ error: "Accesso riservato all'ADMIN" }, { status: 403 });
  const url = new URL(req.url);
  const kind = url.searchParams.get("kind");
  const id = Number(url.searchParams.get("id"));
  if (kind === "challenge") {
    await db.delete(challenges).where(eq(challenges.id, id));
    await audit(session.userId, "DELETE_CHALLENGE", "challenge", id, {});
    return Response.json({ ok: true });
  }
  if (kind === "achievement") {
    await db.delete(achievements).where(eq(achievements.id, id));
    await audit(session.userId, "DELETE_ACHIEVEMENT", "achievement", id, {});
    return Response.json({ ok: true });
  }
  return Response.json({ error: "Operazione non riconosciuta." }, { status: 400 });
}

export { LEVEL_XP };
