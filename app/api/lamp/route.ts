import { createHash } from "node:crypto";
import { z } from "zod";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

const Signup = z.object({
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
  lang: z.enum(["mn", "en"]),
  distance: z.union([z.literal(50), z.literal(21), z.literal(5)]).nullish(),
  source: z.string().max(60).nullish(),
  // Hidden field that only bots fill in.
  website: z.string().max(200).optional(),
});

// Generous, because phones on one mobile network or cafe wifi can share an address.
const MAX_PER_HOUR = 60;
const HOUR_MS = 3_600_000;

type Sql = Awaited<ReturnType<typeof db>>;

const reply = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "cache-control": "no-store" } });

async function countLamps(sql: Sql) {
  const [row] = await sql<{ n: number }[]>`SELECT count(*)::int AS n FROM signups`;
  return row.n;
}

// The visitor's address is only kept as a short-lived hash, never in the clear.
async function overLimit(sql: Sql, request: Request) {
  const slot = Math.floor(Date.now() / HOUR_MS);
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  const key = createHash("sha256").update(`${slot}|${ip}`).digest("hex");
  await sql`DELETE FROM signup_rate WHERE expires_at < now()`;
  const [row] = await sql<{ hits: number }[]>`
    INSERT INTO signup_rate (key, expires_at) VALUES (${key}, now() + interval '1 hour')
    ON CONFLICT (key) DO UPDATE SET hits = signup_rate.hits + 1
    RETURNING hits`;
  return row.hits > MAX_PER_HOUR;
}

function fromElsewhere(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host !== request.headers.get("host");
  } catch {
    return true;
  }
}

function failed(error: unknown) {
  console.error("Waitlist database error:", error instanceof Error ? error.message : "unknown");
  return reply({ error: "failed" }, 500);
}

export async function GET() {
  try {
    return reply({ count: await countLamps(await db()) });
  } catch (error) {
    return failed(error);
  }
}

export async function POST(request: Request) {
  if (fromElsewhere(request)) return reply({ error: "origin" }, 403);
  const parsed = Signup.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return reply({ error: "email" }, 400);
  const { email, lang, distance, source, website } = parsed.data;
  try {
    const sql = await db();
    if (!website) {
      if (await overLimit(sql, request)) return reply({ error: "busy" }, 429);
      await sql`
        INSERT INTO signups (email, lang, distance, source)
        VALUES (${email}, ${lang}, ${distance ?? null}, ${source ?? null})
        ON CONFLICT (email) DO UPDATE SET distance = COALESCE(EXCLUDED.distance, signups.distance)`;
    }
    // Same answer for new and repeated emails, so nobody can test who signed up.
    return reply({ count: await countLamps(sql) });
  } catch (error) {
    return failed(error);
  }
}
