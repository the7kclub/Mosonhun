import type { Metadata } from "next";
import { headers } from "next/headers";
import { isIn, isSetUp, readSignups, when } from "@/lib/list";
import { signOut } from "./actions";
import LinkMaker from "./LinkMaker";
import People from "./People";
import SignIn from "./SignIn";
import "./list.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Waitlist | Moson Hun 50",
  description: "Private page.",
  robots: { index: false, follow: false },
};

export default async function ListPage() {
  if (!isSetUp()) {
    return (
      <main className="list list-small">
        <h1>Waitlist</h1>
        <p>
          This page has no password yet. In Vercel, open Environment Variables, add <code>LIST_PASSWORD</code> with at
          least 12 characters, then redeploy.
        </p>
      </main>
    );
  }
  if (!(await isIn())) {
    return (
      <main className="list list-small">
        <h1>Waitlist</h1>
        <SignIn />
      </main>
    );
  }

  const people = (await readSignups()).map((p) => ({
    email: p.email,
    source: p.source ?? "",
    lang: p.lang,
    joined: when(p.created_at),
  }));
  const today = when(new Date()).slice(0, 10);
  const joinedToday = people.filter((p) => p.joined.startsWith(today)).length;
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL ?? (await headers()).get("host");

  return (
    <main className="list">
      <header>
        <div>
          <h1>
            {people.length} {people.length === 1 ? "person" : "people"} on the waitlist
          </h1>
          <p>{joinedToday ? `${joinedToday} joined today` : "Nobody has joined today yet"}</p>
        </div>
        <form action={signOut}>
          <button type="submit" className="list-out">
            Sign out
          </button>
        </form>
      </header>

      <details className="list-share" open={!people.length}>
        <summary>Links to share</summary>
        <LinkMaker site={`https://${host}`} />
      </details>

      {people.length > 0 && <People people={people} today={today} />}
    </main>
  );
}
