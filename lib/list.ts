import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { db } from "@/lib/db";

const COOKIE = "moson_list";
const STAY_DAYS = 30;
const MIN_LENGTH = 12;
const TRIES_PER_HOUR = 10;

export type Signup = { email: string; lang: string; source: string | null; created_at: Date };

/** The password from Vercel, or null when it is missing or too short to be safe. */
function password() {
  const value = process.env.LIST_PASSWORD?.trim();
  return value && value.length >= MIN_LENGTH ? value : null;
}

export const isSetUp = () => password() !== null;

const sign = (secret: string, until: string) => createHmac("sha256", secret).update(`list|${until}`).digest("hex");

function same(a: string, b: string) {
  const hash = (text: string) => createHash("sha256").update(text).digest();
  return timingSafeEqual(hash(a), hash(b));
}

export async function isIn() {
  const secret = password();
  const [until, mark] = (await cookies()).get(COOKIE)?.value.split(".") ?? [];
  return !!secret && !!mark && Number(until) > Date.now() && same(mark, sign(secret, until));
}

/** Checks a typed password. Ten tries an hour for one connection. */
export async function enter(typed: string): Promise<"in" | "wrong" | "busy"> {
  const secret = password();
  if (!secret) return "wrong";
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  const slot = Math.floor(Date.now() / 3_600_000);
  const key = createHash("sha256").update(`list|${slot}|${ip}`).digest("hex");
  const sql = await db();
  const [row] = await sql<{ hits: number }[]>`
    INSERT INTO signup_rate (key, expires_at) VALUES (${key}, now() + interval '1 hour')
    ON CONFLICT (key) DO UPDATE SET hits = signup_rate.hits + 1
    RETURNING hits`;
  if (row.hits > TRIES_PER_HOUR) return "busy";
  if (!same(typed.trim(), secret)) return "wrong";
  const until = String(Date.now() + STAY_DAYS * 86_400_000);
  (await cookies()).set(COOKIE, `${until}.${sign(secret, until)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/list",
    maxAge: STAY_DAYS * 86_400,
  });
  return "in";
}

export async function leave() {
  (await cookies()).delete({ name: COOKIE, path: "/list" });
}

export async function readSignups() {
  const sql = await db();
  return sql<Signup[]>`SELECT email, lang, source, created_at FROM signups ORDER BY created_at DESC, id DESC`;
}

const clock = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Ulaanbaatar",
  dateStyle: "short",
  timeStyle: "short",
});
/** Mongolian time, such as 2026-12-25 18:42. */
export const when = (date: Date) => clock.format(date);
