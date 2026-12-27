"use client";

import { useMemo, useState } from "react";

/** joined is Mongolian time, such as 2026-12-25 18:42, so it sorts as text. */
export type Person = { email: string; source: string; lang: string; joined: string };

const COLUMNS = [
  ["email", "Email"],
  ["source", "Source"],
  ["lang", "Language"],
  ["joined", "Joined"],
] as const;
type Column = (typeof COLUMNS)[number][0];

const PERIODS: Record<string, [string, number]> = {
  all: ["Any time", Infinity],
  today: ["Today", 1],
  week: ["Last 7 days", 7],
  month: ["Last 30 days", 30],
};
const PAGE = 100;
const MOST_DAYS = 90;
const DAY = 86_400_000;

const sourceName = (source: string) => source || "No source";
const langName = (lang: string) => (lang === "mn" ? "Mongolian" : "English");
const dayOf = (p: Person) => p.joined.slice(0, 10);
const shift = (day: string, by: number) => new Date(Date.parse(day) + by * DAY).toISOString().slice(0, 10);
const shortDay = (day: string) =>
  new Date(day).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const many = (n: number) => `${n} ${n === 1 ? "person" : "people"}`;

// Visitors can type anything, so a value that Excel would run as a formula is kept as text.
function cell(value: string) {
  const text = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${text.replace(/"/g, '""')}"`;
}

function download(people: Person[], today: string) {
  const rows = [["email", "source", "language", "joined"], ...people.map((p) => [p.email, p.source, langName(p.lang), p.joined])];
  // The first character tells Excel that the file is UTF-8.
  const csv = `\uFEFF${rows.map((r) => r.map(cell).join(",")).join("\r\n")}`;
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `moson-hun-50-waitlist-${today}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export default function People({ people, today }: { people: Person[]; today: string }) {
  const [search, setSearch] = useState("");
  const [source, setSource] = useState<string | null>(null);
  const [lang, setLang] = useState("");
  const [period, setPeriod] = useState("all"); // a key of PERIODS, or one day such as 2026-12-25
  const [sort, setSort] = useState<{ by: Column; down: boolean }>({ by: "joined", down: true });
  const [shown, setShown] = useState(PAGE);
  const [copied, setCopied] = useState(false);

  const filtering = !!search.trim() || source !== null || !!lang || period !== "all";
  const oneDay = period in PERIODS ? null : period;

  // Everything but one filter, so the chart can still show the other days and the list the other sources.
  const { list, forDays, forSources } = useMemo(() => {
    const words = search.trim().toLowerCase();
    const since = oneDay || period === "all" ? "" : shift(today, 1 - PERIODS[period][1]);
    const matches = (p: Person) => (!words || `${p.email} ${p.source}`.toLowerCase().includes(words)) && (!lang || p.lang === lang);
    const inSource = (p: Person) => source === null || p.source === source;
    const inPeriod = (p: Person) => (oneDay ? dayOf(p) === oneDay : dayOf(p) >= since);
    const base = people.filter(matches);
    const list = base.filter((p) => inSource(p) && inPeriod(p));
    const way = sort.down ? -1 : 1;
    list.sort((a, b) => way * a[sort.by].localeCompare(b[sort.by]) || b.joined.localeCompare(a.joined));
    return {
      list,
      forDays: base.filter(inSource),
      forSources: base.filter(inPeriod),
    };
  }, [people, today, search, source, lang, period, oneDay, sort]);

  const sources = useMemo(() => {
    const counts = new Map<string, number>(people.map((p) => [p.source, 0]));
    for (const p of forSources) counts.set(p.source, counts.get(p.source)! + 1);
    return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [people, forSources]);

  const days = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of forDays) counts.set(dayOf(p), (counts.get(dayOf(p)) ?? 0) + 1);
    const first = people.reduce((d, p) => (dayOf(p) < d ? dayOf(p) : d), today);
    const everyDay = (Date.parse(today) - Date.parse(first)) / DAY + 1;
    // At least a week, so one busy day does not fill the whole chart.
    const n = Math.max(7, Math.min(MOST_DAYS, everyDay, PERIODS[period]?.[1] ?? Infinity));
    return Array.from({ length: n }, (_, i) => shift(today, i + 1 - n)).map((day) => ({ day, n: counts.get(day) ?? 0 }));
  }, [people, today, forDays, period]);

  function change(update: () => void) {
    update();
    setShown(PAGE);
    setCopied(false);
  }
  function clear() {
    change(() => {
      setSearch("");
      setSource(null);
      setLang("");
      setPeriod("all");
    });
  }

  return (
    <>
      <div className="list-filters" role="search">
        <label>
          Search
          <input
            type="search"
            value={search}
            placeholder="Email or source"
            autoCapitalize="none"
            spellCheck={false}
            onChange={(e) => change(() => setSearch(e.target.value))}
          />
        </label>
        <label>
          Source
          <select
            value={source === null ? "all" : `=${source}`}
            onChange={(e) => change(() => setSource(e.target.value === "all" ? null : e.target.value.slice(1)))}
          >
            <option value="all">All sources</option>
            {sources.map(([name]) => (
              <option key={name} value={`=${name}`}>
                {sourceName(name)}
              </option>
            ))}
          </select>
        </label>
        <label>
          Language
          <select value={lang} onChange={(e) => change(() => setLang(e.target.value))}>
            <option value="">Both</option>
            <option value="mn">Mongolian</option>
            <option value="en">English</option>
          </select>
        </label>
        <label>
          Joined
          <select value={period} onChange={(e) => change(() => setPeriod(e.target.value))}>
            {Object.entries(PERIODS).map(([key, [name]]) => (
              <option key={key} value={key}>
                {name}
              </option>
            ))}
            {oneDay && <option value={oneDay}>{shortDay(oneDay)}</option>}
          </select>
        </label>
      </div>

      <div className="list-top">
        <Days days={days} chosen={oneDay ?? (period === "today" ? today : null)} onChoose={(day) => change(() => setPeriod(day === oneDay ? "all" : day))} />
        <section>
          <h2>Where they came from</h2>
          <ul className="list-from">
            {sources.map(([name, n]) => (
              <li key={name}>
                <button
                  type="button"
                  aria-pressed={source === name}
                  onClick={() => change(() => setSource(source === name ? null : name))}
                >
                  <span>{sourceName(name)}</span>
                  <b>{n}</b>
                  <i style={{ width: `${(n / Math.max(1, sources[0][1])) * 100}%` }} />
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="list-found">
        <p role="status">
          {filtering ? `${list.length} of ${many(people.length)}` : `All ${many(people.length)}`}
          {filtering && (
            <button type="button" onClick={clear}>
              Clear filters
            </button>
          )}
        </p>
        <div className="list-do">
          <button
            type="button"
            className="list-copy"
            disabled={!list.length}
            onClick={async () => {
              await navigator.clipboard.writeText(list.map((p) => p.email).join(", "));
              setCopied(true);
            }}
          >
            {copied ? "Copied" : list.length === 1 ? "Copy email" : `Copy ${list.length} emails`}
          </button>
          <button type="button" className="list-main" disabled={!list.length} onClick={() => download(list, today)}>
            Download for Excel
          </button>
        </div>
      </div>

      {list.length ? (
        <div className="list-table">
          <table>
            <thead>
              <tr>
                {COLUMNS.map(([key, name]) => {
                  const on = sort.by === key;
                  return (
                    <th key={key} aria-sort={on ? (sort.down ? "descending" : "ascending") : undefined}>
                      <button
                        type="button"
                        onClick={() => change(() => setSort({ by: key, down: on ? !sort.down : key === "joined" }))}
                      >
                        {name}
                        <svg viewBox="0 0 10 14" aria-hidden="true">
                          <path d="M5 1 9 5.5H1z" opacity={on && !sort.down ? 1 : 0.35} />
                          <path d="M5 13 1 8.5h8z" opacity={on && sort.down ? 1 : 0.35} />
                        </svg>
                      </button>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {list.slice(0, shown).map((p) => (
                <tr key={p.email}>
                  <td>{p.email}</td>
                  <td>{sourceName(p.source)}</td>
                  <td>{langName(p.lang)}</td>
                  <td>{p.joined}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p>Nobody matches these filters.</p>
      )}
      {list.length > shown && (
        <button type="button" className="list-more" onClick={() => setShown(shown + PAGE)}>
          Show {Math.min(PAGE, list.length - shown)} more
        </button>
      )}
    </>
  );
}

function Days(props: { days: { day: string; n: number }[]; chosen: string | null; onChoose: (day: string) => void }) {
  const { days, chosen, onChoose } = props;
  const [over, setOver] = useState<number | null>(null);
  const most = Math.max(1, ...days.map((d) => d.n));
  const peak = days.findIndex((d) => d.n === most);
  const middle = Math.floor((days.length - 1) / 2);
  const at = over ?? (days[peak]?.n ? peak : null);
  const label = at === null ? null : over === null ? String(days[at].n) : `${shortDay(days[at].day)}: ${many(days[at].n)}`;
  const place = at === null ? 0 : ((at + 0.5) / days.length) * 100;
  return (
    <section>
      <h2>Joined each day</h2>
      <div className="list-days" onPointerLeave={() => setOver(null)}>
        {label && (
          <output style={{ left: `${place}%`, transform: `translateX(-${place}%)` }}>{label}</output>
        )}
        {days.map(({ day, n }, i) => (
          <button
            key={day}
            type="button"
            aria-label={`${shortDay(day)}: ${many(n)}`}
            aria-pressed={chosen === day}
            data-dim={chosen !== null && chosen !== day}
            onPointerEnter={() => setOver(i)}
            onFocus={() => setOver(i)}
            onBlur={() => setOver(null)}
            onClick={() => onChoose(day)}
          >
            <i style={{ height: `${(n / most) * 100}%` }} />
          </button>
        ))}
      </div>
      <p className="list-axis" aria-hidden="true">
        <span>{shortDay(days[0].day)}</span>
        <span>{shortDay(days[middle].day)}</span>
        <span>{shortDay(days[days.length - 1].day)}</span>
      </p>
    </section>
  );
}
