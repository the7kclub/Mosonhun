import type { Metadata } from "next";
import { headers } from "next/headers";
import { isIn, isSetUp, readSignups, when } from "@/lib/list";
import { signOut } from "./actions";
import LinkMaker from "./LinkMaker";
import SignIn from "./SignIn";
import "./list.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Waitlist | Moson Hun 50",
  description: "Private page.",
  robots: { index: false, follow: false },
};

const SHOWN = 500;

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

  const people = await readSignups();
  const counts = new Map<string, number>();
  for (const { source } of people) counts.set(source ?? "", (counts.get(source ?? "") ?? 0) + 1);
  const sources = [...counts].sort((a, b) => b[1] - a[1]);
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL ?? (await headers()).get("host");

  return (
    <main className="list">
      <header>
        <h1>
          {people.length} {people.length === 1 ? "person" : "people"} on the waitlist
        </h1>
        <div className="list-do">
          {people.length > 0 && (
            <a href="/list/csv" download>
              Download for Excel
            </a>
          )}
          <form action={signOut}>
            <button type="submit">Sign out</button>
          </form>
        </div>
      </header>

      <div className="list-top">
        <section>
          <h2>Where they came from</h2>
          {sources.length ? (
            <ul className="list-from">
              {sources.map(([name, n]) => (
                <li key={name}>
                  <span>{name || "No source"}</span>
                  <b>{n}</b>
                  <i style={{ width: `${(n / sources[0][1]) * 100}%` }} />
                </li>
              ))}
            </ul>
          ) : (
            <p>Nobody has joined yet.</p>
          )}
        </section>
        <section>
          <h2>Links to share</h2>
          <LinkMaker site={`https://${host}`} />
        </section>
      </div>

      {people.length > 0 && (
        <div className="list-table">
          <table>
            <thead>
              <tr>
                <th>Email</th>
                <th>Source</th>
                <th>Language</th>
                <th>Joined</th>
              </tr>
            </thead>
            <tbody>
              {people.slice(0, SHOWN).map((p) => (
                <tr key={p.email}>
                  <td>{p.email}</td>
                  <td>{p.source ?? "No source"}</td>
                  <td>{p.lang === "mn" ? "Mongolian" : "English"}</td>
                  <td>{when(p.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {people.length > SHOWN && <p>Showing the newest {SHOWN}. The Excel file has everyone.</p>}
    </main>
  );
}
