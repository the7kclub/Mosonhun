"use client";

import { useState } from "react";

const clean = (text: string) =>
  text
    .toLowerCase()
    .trim()
    .replace(/[\s_]+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .slice(0, 60);

export default function LinkMaker({ site }: { site: string }) {
  const [place, setPlace] = useState("");
  const [copied, setCopied] = useState("");
  const typed = clean(place);
  const names = ["7k-bio", "mosonhun-bio", ...(typed && typed !== "7k-bio" && typed !== "mosonhun-bio" ? [typed] : [])];

  async function copy(link: string) {
    await navigator.clipboard.writeText(link);
    setCopied(link);
  }

  return (
    <>
      <label htmlFor="place">New place, in Latin letters</label>
      <input
        id="place"
        value={place}
        placeholder="poster-ub"
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        onChange={(e) => setPlace(e.target.value)}
      />
      <ul className="list-links">
        {names.map((name) => {
          const link = `${site}/?from=${name}`;
          return (
            <li key={name}>
              <code>{link}</code>
              <button type="button" onClick={() => copy(link)}>
                {copied === link ? "Copied" : "Copy"}
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}
