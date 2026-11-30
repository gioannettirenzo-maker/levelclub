import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { db } from "@/db";
import { users, players } from "@/db/schema";
import { eq } from "drizzle-orm";

function secret() {
  const s = process.env.SESSION_SECRET || process.env.AUTH_SECRET;
  if (s) return new TextEncoder().encode(s);
  // Fallback sicuro: deriva il segreto dal DATABASE_URL (nessun segreto hardcoded nel codice).
  // In produzione impostare sempre SESSION_SECRET nelle variabili d'ambiente.
  const dbUrl = process.env.DATABASE_URL || "level-club-fallback";
  let h = 0;
  for (let i = 0; i < dbUrl.length; i++) h = (h * 31 + dbUrl.charCodeAt(i)) >>> 0;
  return new TextEncoder().encode(`level-club-session-${h}-${dbUrl.length}`);
}

export async function hashPassword(pw: string) {
  return bcrypt.hash(pw, 12);
}
export async function verifyPassword(pw: string, hash: string) {
  return bcrypt.compare(pw, hash);
}

export type SessionPayload = { userId: number; role: string; email: string };

export async function createSession(payload: SessionPayload) {
  const token = await new SignJWT(payload as unknown as Record<string, unknown>)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret());
  const store = await cookies();
  store.set("lc_session", token, {
    httpOnly: true,
    sameSite: "lax",
    // Secure solo se esplicitamente richiesto (COOKIE_SECURE=true) in produzione HTTPS.
    // Forzarlo su HTTP impedisce al browser di inviare il cookie -> sessione persa.
    secure: process.env.COOKIE_SECURE === "true",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return token;
}

export async function getSession(): Promise<SessionPayload | null> {
  try {
    const store = await cookies();
    const token = store.get("lc_session")?.value;
    if (!token) return null;
    const { payload } = await jwtVerify(token, secret());
    return payload as unknown as SessionPayload;
  } catch {
    return null;
  }
}

export async function clearSession() {
  const store = await cookies();
  store.delete("lc_session");
}

export async function requireUser() {
  const s = await getSession();
  if (!s) throw new Error("UNAUTHORIZED");
  return s;
}

export async function requireAdmin() {
  const s = await getSession();
  if (!s || s.role !== "ADMIN") throw new Error("FORBIDDEN");
  return s;
}

export async function getCurrentPlayer() {
  const s = await getSession();
  if (!s) return null;
  const [u] = await db.select().from(users).where(eq(users.id, s.userId)).limit(1);
  if (!u) return null;
  const [p] = await db.select().from(players).where(eq(players.userId, u.id)).limit(1);
  return { user: u, player: p ?? null, session: s };
}

export function unauthorized() {
  return Response.json({ error: "Non autorizzato" }, { status: 401 });
}
export function forbidden() {
  return Response.json({ error: "Accesso riservato all'ADMIN" }, { status: 403 });
}
