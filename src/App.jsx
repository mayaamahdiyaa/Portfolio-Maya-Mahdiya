
import React, { useEffect, useRef, useState } from "react";
import TrackScene, { LEN, STOPS } from "./TrackScene.jsx";
import { profile, content, projects } from "./data.js";

const maxScroll = () =>
  document.documentElement.scrollHeight - window.innerHeight;

const clock = (s) =>
  `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

function createAudio() {
  const ctx = new AudioContext();

  const noise = ctx.createBuffer(1, ctx.sampleRate * 0.09, ctx.sampleRate);
  noise.getChannelData(0).forEach(
    (_, i, a) => (a[i] = (Math.random() * 2 - 1) * (1 - i / a.length))
  );

  const tone = (freq, dur, vol, type = "triangle", delay = 0) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const start = ctx.currentTime + delay;

    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(vol, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + dur);

    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + dur);
  };

  const step = () => {
    const src = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();

    filter.frequency.value = 1200;
    src.buffer = noise;
    src.connect(filter).connect(ctx.destination);
    src.start();
  };

  const notes = [262, 330, 392, 494, 440, 392, 330, 294];
  let n = 0;

  const music = setInterval(() => {
    if (ctx.state === "running") {
      tone(notes[n++ % notes.length], 0.35, 0.05);
    }
  }, 320);

  return {
    ctx,
    tone,
    step,
    close: () => {
      clearInterval(music);
      ctx.close();
    },
  };
}

const MonitorIcon = () => (
  <svg viewBox="0 0 64 64" aria-hidden="true">
    <rect x="4" y="8" width="56" height="38" rx="5" fill="#0a5cff" />
    <rect x="9" y="13" width="46" height="28" rx="2" fill="#071629" />
    <path
      d="M24 21l-7 6 7 6M40 21l7 6-7 6M35 19l-6 16"
      fill="none"
      stroke="#c8ff2e"
      strokeWidth="3"
      strokeLinecap="round"
    />
    <path d="M26 46h12l3 10H23z" fill="#8fa3bf" />
    <rect x="17" y="55" width="30" height="4" rx="2" fill="#8fa3bf" />
  </svg>
);

const MedalIcon = () => (
  <svg viewBox="0 0 64 64" aria-hidden="true">
    <path d="M14 3h14l10 23H25z" fill="#0a5cff" />
    <path d="M50 3H36L26 26h13z" fill="#3d82ff" />
    <circle cx="32" cy="41" r="19" fill="#f5b731" />
    <circle cx="32" cy="41" r="14" fill="#ffd866" />
    <path
      d="M32 31l3 6.5 7 .8-5.2 4.8 1.4 7-6.2-3.6-6.2 3.6 1.4-7-5.2-4.8 7-.8z"
      fill="#b97d0c"
    />
  </svg>
);

function Shot({ project }) {
  const [broken, setBroken] = useState(false);

  return (
    <div className="shot">
      {broken ? (
        <span>{project.name}</span>
      ) : (
        <img
          src={project.image}
          alt={project.name}
          onError={() => setBroken(true)}
        />
      )}
    </div>
  );
}

function Projects({ t, lang }) {
  const [i, setI] = useState(0);
  const p = projects[i];

  const move = (n) =>
    setI((i + n + projects.length) % projects.length);

  return (
    <>
      <Shot key={p.image} project={p} />

      <h3>{p.name}</h3>

      <p className="meta">
        {p.role[lang]}
        <br />
        {p.stack}
      </p>

      <p>{p.desc[lang]}</p>

      {p.link ? (
        <a
          className="visit"
          href={p.link}
          target="_blank"
          rel="noreferrer"
        >
          {t.visit} ↗
        </a>
      ) : (
        <span className="visit off">{t.soon}</span>
      )}

      <div className="pager">
        <button aria-label={t.prev} onClick={() => move(-1)}>
          ←
        </button>

        <b>
          {i + 1} / {projects.length}
        </b>

        <button aria-label={t.next} onClick={() => move(1)}>
          →
        </button>
      </div>
    </>
  );
}

const List = ({ items }) =>
  items.map(([title, meta, detail]) => (
    <details key={title} name="stage">
      <summary>
        <b>{title}</b>
        <span>{meta}</span>
      </summary>

      <p>{detail}</p>
    </details>
  ));

export default function App() {
  const [phase, setPhase] = useState("intro");
  const [lights, setLights] = useState(0);
  const [at, setAt] = useState(0);
  const [time, setTime] = useState(0);
  const [lang, setLang] = useState("id");
  const [theme, setTheme] = useState("dark");
  const [sound, setSound] = useState(false);
  const [map, setMap] = useState(false);
  const [copied, setCopied] = useState(false);

  const progress = useRef(0);
  const audio = useRef(null);

  const t = content[lang];

  const finished = at >= LEN - 1;

  const stage = STOPS.reduce(
    (n, d, i) => (at >= d - 8 ? i : n),
    0
  );

  const showCard =
    !finished &&
    stage > 0 &&
    stage < 6 &&
    at < STOPS[stage + 1] - 14;

  // ==========================================
  // CONTACT LINKS
  // ==========================================

  const gmailLink = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
    profile.email
  )}`;

  const contactItems = [
    {
      label: "LinkedIn",
      href: profile.linkedin,
    },
    {
      label: "WhatsApp",
      href: profile.whatsapp,
    },
    {
      label: "Email",
      href: gmailLink,
    },
    {
      label: "Instagram",
      href: profile.instagram,
    },
  ];

  const contacts = contactItems.map(({ label, href }) => (
    <a
      key={label}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
    >
      {label} ↗
    </a>
  ));

  // ==========================================
  // AUDIO
  // ==========================================

  const setAudio = (on) => {
    audio.current ||= createAudio();

    on
      ? audio.current.ctx.resume()
      : audio.current.ctx.suspend();

    setSound(on);
  };

  useEffect(() => {
    return () => {
      audio.current?.close();
      audio.current = null;
    };
  }, []);

  // ==========================================
  // THEME & LANGUAGE
  // ==========================================

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.lang = lang;
  }, [theme, lang]);

  // ==========================================
  // SCROLL PROGRESS
  // ==========================================

  useEffect(() => {
    history.scrollRestoration = "manual";
    window.scrollTo(0, 0);

    const onScroll = () => {
      const max = maxScroll();

      progress.current =
        max > 0
          ? Math.min(window.scrollY / max, 1)
          : 0;

      setAt(Math.round(progress.current * LEN));
    };

    window.addEventListener("scroll", onScroll, {
      passive: true,
    });

    return () =>
      window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow =
      phase === "run" ? "" : "hidden";

    return () => {
      document.body.style.overflow = "";
    };
  }, [phase]);

  // ==========================================
  // COUNTDOWN 3, 2, 1, GO
  // ==========================================

  useEffect(() => {
    if (phase !== "countdown") return;

    audio.current?.tone(
      lights === 3 ? 880 : 440,
      0.3,
      0.15,
      "square"
    );

    const id = setTimeout(() => {
      if (lights === 3) {
        setPhase("run");
      } else {
        setLights(lights + 1);
      }
    }, 800);

    return () => clearTimeout(id);
  }, [phase, lights]);

  // ==========================================
  // TIMER
  // ==========================================

  useEffect(() => {
    if (phase !== "run" || finished) return;

    const id = setInterval(() => {
      setTime((s) => s + 1);
    }, 1000);

    return () => clearInterval(id);
  }, [phase, finished]);

  // ==========================================
  // RUNNING SOUND
  // ==========================================

  useEffect(() => {
    if (sound && phase === "run" && at % 2 === 0) {
      audio.current?.step();
    }
  }, [at]);

  // ==========================================
  // FINISH FANFARE
  // ==========================================

  useEffect(() => {
    if (!finished || !sound) return;

    [523, 659, 784, 1047, 784, 1047].forEach(
      (f, i) => {
        audio.current?.tone(
          f,
          0.4,
          0.14,
          "square",
          i * 0.16
        );
      }
    );
  }, [finished]);

  // ==========================================
  // KEYBOARD MOVEMENT
  // ==========================================

  useEffect(() => {
    if (phase !== "run") return;

    let frame = 0;

    const run = () => {
      window.scrollBy({
        top: 14,
        behavior: "instant",
      });

      frame = requestAnimationFrame(run);
    };

    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };

    const down = (e) => {
      if (
        !["Space", "ArrowUp"].includes(e.code) ||
        e.target.closest?.("button, a, summary")
      ) {
        return;
      }

      e.preventDefault();

      if (!frame) run();
    };

    window.addEventListener("keydown", down);
    window.addEventListener("keyup", stop);
    window.addEventListener("blur", stop);

    return () => {
      stop();

      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", stop);
      window.removeEventListener("blur", stop);
    };
  }, [phase]);

  // ==========================================
  // ROUTE NAVIGATION
  // ==========================================

  const jump = (i) => {
    setMap(false);
    setPhase("run");
    setLights(3);

    const d =
      i === 0
        ? 0
        : i === 6
          ? LEN
          : STOPS[i] + 5;

    requestAnimationFrame(() => {
      window.scrollTo({
        top: (maxScroll() * d) / LEN,
        behavior: "smooth",
      });
    });
  };

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <>
      <TrackScene
        progress={progress}
        stages={t.stages}
        theme={theme}
        lights={lights}
        finished={finished}
      />

      <div className="scroll-space" />

      {/* TOP NAVIGATION */}

      <header className="topbar">
        <b>MAYA MAHDIYA</b>

        <nav>
          <button
            onClick={() =>
              setLang(lang === "id" ? "en" : "id")
            }
          >
            {lang === "id" ? "ID" : "EN"}
          </button>

          <button
            onClick={() =>
              setTheme(
                theme === "dark" ? "light" : "dark"
              )
            }
          >
            {theme === "dark"
              ? `☾ ${t.night}`
              : `☀ ${t.day}`}
          </button>

          <button
            aria-pressed={sound}
            onClick={() => setAudio(!sound)}
          >
            {sound ? "🔊" : "🔇"}{" "}
            <span>{t.sound}</span>
          </button>

          <button
            aria-expanded={map}
            onClick={() => setMap(!map)}
          >
            ☰ <span>{t.map}</span>
          </button>
        </nav>

        <i
          style={{
            width: `${(at / LEN) * 100}%`,
          }}
        />
      </header>

      {/* COURSE MAP */}

      {map && (
        <aside className="course-map">
          <small>{t.map}</small>

          <ol>
            {t.stages.map(([name, sub], i) => (
              <li key={i}>
                <button
                  className={
                    i === stage ? "active" : ""
                  }
                  onClick={() => jump(i)}
                >
                  <i />
                  <b>{name}</b>
                  <span>{sub}</span>
                </button>
              </li>
            ))}
          </ol>

          <small>{t.contact}</small>

          <div className="contacts">
            {contacts}
          </div>
        </aside>
      )}

      {/* COUNTDOWN */}

      {phase === "countdown" && (
        <div className="count" key={lights}>
          {lights < 3 ? 3 - lights : "GO!"}
        </div>
      )}

      {/* INTRO / BIB */}

      {at < 14 && phase !== "countdown" && (
        <div className={`intro ${phase}`}>
          <div className="bib">
            <div className="bib-band">
              MAYA MAHDIYA
              <small>ALL ROLE HUMAN</small>
            </div>

            <div className="bib-number">029</div>

            <div className="bib-foot">
              <span>UI/UX</span>
              <span>Front-End</span>
              <span>Athlete</span>
            </div>
          </div>

          {phase === "intro" && (
            <button
              className="primary"
              onClick={() => {
                setAudio(true);
                setPhase("countdown");
              }}
            >
              {t.start}
            </button>
          )}

          {phase === "run" && (
            <div className="hint">
              <p>{t.intro}</p>
              <b>{t.hint}</b>
            </div>
          )}
        </div>
      )}

      {/* CONTENT CARDS */}

      {showCard && (
        <article
          className="card"
          key={`${stage}-${lang}`}
        >
          <small>
            0{stage} · {t.stages[stage][1]}
          </small>

          {stage === 1 ? (
            <>
              <h2 className="hook">{t.hook}</h2>

              <div className="pillars">
                {t.pillars.map(([title, text]) => (
                  <div key={title}>
                    <b>{title}</b>
                    <span>{text}</span>
                  </div>
                ))}
              </div>

              <p className="meta">{t.edu}</p>

              <details>
                <summary>
                  <b>{t.skills}</b>
                </summary>

                <p>{t.skillList}</p>
              </details>
            </>
          ) : (
            <>
              <h2>{t.stages[stage][0]}</h2>

              {stage === 2 && (
                <List items={t.tech} />
              )}

              {stage === 3 && (
                <Projects t={t} lang={lang} />
              )}

              {stage === 4 && (
                <List items={t.athlete} />
              )}

              {stage === 5 && (
                <div className="certs">
                  {["tech", "athlete"].map(
                    (key, i) => {
                      const link =
                        profile.certificates[key];

                      return (
                        <a
                          key={key}
                          href={link || undefined}
                          target="_blank"
                          rel="noreferrer"
                        >
                          {i ? (
                            <MedalIcon />
                          ) : (
                            <MonitorIcon />
                          )}

                          <b>{t.certs[i]}</b>

                          <span>
                            {link
                              ? `${t.open} ↗`
                              : t.soon}
                          </span>
                        </a>
                      );
                    }
                  )}
                </div>
              )}
            </>
          )}
        </article>
      )}

      {/* FINISH SCREEN */}

      {finished && (
        <div className="finish-screen">
          <div
            className="rain"
            aria-hidden="true"
          >
            {Array.from(
              { length: 60 },
              (_, i) => (
                <i
                  key={i}
                  style={{
                    left: `${(i * 37) % 100}%`,
                    background: [
                      "#c8ff2e",
                      "#0a5cff",
                      "#fff",
                      "#ffd866",
                    ][i % 4],
                    animationDelay: `${-(i % 17) * 0.3}s`,
                    animationDuration: `${3 + (i % 5) * 0.6}s`,
                  }}
                />
              )
            )}
          </div>

          <div className="finisher">
            <div className="trophy">
              <MedalIcon />
            </div>

            <small>{t.finishTag}</small>

            <h1>FINISHER</h1>

            <h2>{t.finish}</h2>

            <div className="stats">
              <div>
                <b>800 m</b>
                <span>
                  UI/UX · Front-End · Athlete
                </span>
              </div>

              <div>
                <b>{clock(time)}</b>
                <span>{t.time}</span>
              </div>
            </div>

            <div className="actions">
              <button
                onClick={() =>
                  navigator.clipboard
                    .writeText(profile.email)
                    .then(() => setCopied(true))
                }
              >
                {copied ? t.copied : t.copy}
              </button>

              <button
                onClick={() => {
                  setTime(0);
                  setCopied(false);
                  jump(0);
                }}
              >
                {t.again} ↺
              </button>
            </div>

            {/* FINISH CONTACTS - WITHOUT EMAIL */}

            <div className="contacts">
              {contactItems
                .filter(
                  (item) => item.label !== "Email"
                )
                .map(({ label, href }) => (
                  <a
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {label} ↗
                  </a>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* RUNNING HUD */}

      {phase === "run" && !finished && (
        <div className="hud">
          <small>
            0{stage}/06 ·{" "}
            <em>{t.stages[stage][0]}</em>
          </small>

          <strong>
            {Math.round((at / LEN) * 800)} m
          </strong>

          <small>{clock(time)}</small>
        </div>
      )}
    </>
  );
}
