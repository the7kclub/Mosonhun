"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { COPY, DISTANCES, type Distance, type Lang } from "@/lib/copy";
import { startLake, type Lake } from "@/lib/scene";
import { singIce } from "@/lib/sound";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
type ErrorKey = keyof (typeof COPY)["mn"]["errors"];

export default function Waitlist() {
  const [lang, setLang] = useState<Lang>("mn");
  const [email, setEmail] = useState("");
  const [distance, setDistance] = useState<Distance | null>(null);
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState<ErrorKey | null>(null);
  const [count, setCount] = useState(0);
  const [sound, setSound] = useState(false);
  const [hint, setHint] = useState(true);
  const [copied, setCopied] = useState(false);
  const root = useRef<HTMLElement>(null);
  const ice = useRef<HTMLCanvasElement>(null);
  const top = useRef<HTMLCanvasElement>(null);
  const banner = useRef<HTMLElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const doneTitle = useRef<HTMLHeadingElement>(null);
  const trap = useRef<HTMLInputElement>(null);
  const lake = useRef<Lake | null>(null);
  const soundRef = useRef(false);
  const t = COPY[lang];

  useEffect(() => {
    const scene = startLake(root.current!, ice.current!, top.current!, banner.current!, (strength) => {
      setHint(false);
      if (soundRef.current) singIce(strength);
    });
    lake.current = scene;
    if (new URLSearchParams(location.search).get("lang") === "en") setLang("en");
    fetch("/api/lamp")
      .then((r) => (r.ok ? (r.json() as Promise<{ count: number }>) : Promise.reject(r)))
      .then((r) => scene.setCount(r.count))
      .catch(() => undefined); // the lake simply stays dark
    return () => scene.destroy();
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    lake.current?.setLogo(`/assets/logo-${lang}.svg`);
  }, [lang]);

  useEffect(() => {
    if (state === "done") doneTitle.current?.focus();
    else lake.current?.setPower(EMAIL.test(email.trim()) ? 1 : Math.min(0.6, email.length / 30));
  }, [email, state]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (state !== "idle") return;
    if (!EMAIL.test(email.trim())) {
      setError("email");
      input.current?.focus();
      return;
    }
    setError(null);
    setState("sending");
    try {
      const response = await fetch("/api/lamp", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email,
          lang,
          distance,
          source: new URLSearchParams(location.search).get("utm_source")?.slice(0, 60),
          website: trap.current?.value,
        }),
      });
      const result = (await response.json()) as { count?: number; error?: string };
      if (!response.ok || result.count === undefined) {
        setError(result.error === "email" || result.error === "busy" ? result.error : "failed");
        setState("idle");
        return;
      }
      setCount(result.count);
      setState("done");
      lake.current?.setCount(result.count);
      lake.current?.join();
      if (soundRef.current) singIce(1);
    } catch {
      setError("failed");
      setState("idle");
    }
  }

  async function share() {
    const url = `${location.origin}/${lang === "en" ? "?lang=en" : ""}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: t.name, url });
      } else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
      }
    } catch {
      // the visitor closed the share sheet
    }
  }

  function toggleSound() {
    soundRef.current = !sound;
    setSound(!sound);
    if (!sound) singIce(0.7);
  }

  return (
    <main ref={root} className="lake">
      <canvas ref={ice} className="lake-layer lake-ice" aria-hidden="true" />
      <canvas ref={top} className="lake-layer" aria-hidden="true" />
      <h1 className="lake-hidden">{t.name}. The Cold Way</h1>

      <header className="lake-head">
        <p className="lake-place">
          {t.place}
          <span>{t.date}</span>
        </p>
        <div className="lake-tools" data-ui>
          <button type="button" className="lake-tool" aria-pressed={sound} onClick={toggleSound}>
            {sound ? t.soundOff : t.soundOn}
          </button>
          <button
            type="button"
            className="lake-tool"
            lang={lang === "mn" ? "en" : "mn"}
            onClick={() => setLang(lang === "mn" ? "en" : "mn")}
          >
            {lang === "mn" ? "English" : "Монгол"}
          </button>
        </div>
      </header>

      <p className="lake-hint" data-gone={!hint || state === "done"}>
        {t.hint}
      </p>

      <section ref={banner} className="lake-banner" data-ui>
        {state === "done" ? (
          <div className="lake-done">
            <div>
              <h2 ref={doneTitle} tabIndex={-1}>
                {t.doneTitle}
              </h2>
              <p>{t.doneText(count)}</p>
            </div>
            <button type="button" className="lake-share" onClick={share}>
              {copied ? t.copied : t.share}
            </button>
          </div>
        ) : (
          <>
            <div className="lake-words">
              <h2>{t.title}</h2>
              <p>{t.text}</p>
            </div>
            <form className="lake-form" onSubmit={submit} noValidate>
              <fieldset className="lake-km">
                <legend>{t.pick}</legend>
                {DISTANCES.map((km) => (
                  <label key={km}>
                    <input
                      type="radio"
                      name="distance"
                      value={km}
                      checked={distance === km}
                      onChange={() => setDistance(km)}
                    />
                    <b>{km}</b> {t.km}
                  </label>
                ))}
              </fieldset>
              <div className="lake-line" data-lit={EMAIL.test(email.trim())}>
                <label className="lake-hidden" htmlFor="email">
                  {t.email}
                </label>
                <input
                  ref={input}
                  id="email"
                  name="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  maxLength={254}
                  placeholder={t.email}
                  value={email}
                  aria-invalid={error === "email"}
                  aria-describedby="email-note"
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setError(null);
                  }}
                />
                <button type="submit" disabled={state === "sending"}>
                  <i aria-hidden="true" />
                  {state === "sending" ? t.sending : t.button}
                </button>
              </div>
              <input ref={trap} className="lake-hidden" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
              <p id="email-note" className="lake-note" role={error ? "alert" : undefined} data-error={!!error}>
                {error ? (
                  t.errors[error]
                ) : (
                  <>
                    {t.note}{" "}
                    <a href="https://www.instagram.com/the.7k.club/" target="_blank" rel="noreferrer">
                      @the.7k.club
                    </a>
                  </>
                )}
              </p>
            </form>
          </>
        )}
      </section>
    </main>
  );
}
