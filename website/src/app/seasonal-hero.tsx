"use client";

import type React from "react";
import Link from "next/link";
import { Md } from "./cms-render";
import { safeCmsHref } from "./cms-content";
import { useSeason } from "./use-season";
import type { CmsSeason, SeasonTheme } from "./seasons";

type Palette = { leafDark: string; leaf: string; leafLight: string; leafInner: string; glow: string; light1: string; light2: string; light3: string; accent: string; ornament: "bow" | "crescent" | "star" | "heart" | "flower" | "shield" | "none" };

const PALETTES: Record<SeasonTheme, Palette> = {
  festive: { leafDark: "#1E8F57", leaf: "#33CC7A", leafLight: "#2BB36B", leafInner: "#167A47", glow: "rgba(51,204,122,.10)", light1: "#F2C46D", light2: "#FAF6F0", light3: "#F2C46D", accent: "#33CC7A", ornament: "bow" },
  "new-year": { leafDark: "#B8873A", leaf: "#F2C46D", leafLight: "#E3B15A", leafInner: "#8E6A2E", glow: "rgba(242,196,109,.10)", light1: "#FAF6F0", light2: "#33CC7A", light3: "#FAF6F0", accent: "#F2C46D", ornament: "star" },
  eid: { leafDark: "#15466B", leaf: "#2B6A96", leafLight: "#E3B15A", leafInner: "#0F3550", glow: "rgba(242,196,109,.08)", light1: "#F2C46D", light2: "#FAF6F0", light3: "#F2C46D", accent: "#F2C46D", ornament: "crescent" },
  diwali: { leafDark: "#B3471B", leaf: "#E8762C", leafLight: "#F2A33C", leafInner: "#8A3412", glow: "rgba(242,163,60,.12)", light1: "#FFD27A", light2: "#FAF6F0", light3: "#FFD27A", accent: "#F2A33C", ornament: "star" },
  easter: { leafDark: "#8FBF8F", leaf: "#B9DDB0", leafLight: "#F3C6D3", leafInner: "#7AAE7A", glow: "rgba(243,198,211,.12)", light1: "#F8E08E", light2: "#FAF6F0", light3: "#F3C6D3", accent: "#B9DDB0", ornament: "flower" },
  kenya: { leafDark: "#1B1B1B", leaf: "#BB1E2D", leafLight: "#1E8F57", leafInner: "#0E0E0E", glow: "rgba(250,246,240,.08)", light1: "#FAF6F0", light2: "#FAF6F0", light3: "#BB1E2D", accent: "#33CC7A", ornament: "shield" },
  valentines: { leafDark: "#A8182B", leaf: "#D7263D", leafLight: "#F06A7C", leafInner: "#7E1020", glow: "rgba(215,38,61,.12)", light1: "#FAD1D8", light2: "#FAF6F0", light3: "#FAD1D8", accent: "#F06A7C", ornament: "heart" },
  brand: { leafDark: "#1E8F57", leaf: "#33CC7A", leafLight: "#2BB36B", leafInner: "#167A47", glow: "rgba(51,204,122,.10)", light1: "#EFE7DC", light2: "#FAF6F0", light3: "#33CC7A", accent: "#33CC7A", ornament: "none" },
};

function Ornament({ kind }: { kind: Palette["ornament"] }) {
  switch (kind) {
    case "bow":
      return <g>
        <path d="M254 476 C 248 492, 240 504, 232 514 L 246 512 L 250 522 C 256 508, 260 494, 262 478 Z" fill="#A8302D" />
        <path d="M266 476 C 272 492, 280 504, 288 514 L 274 512 L 270 522 C 264 508, 260 494, 258 478 Z" fill="#A8302D" />
        <path d="M260 470 C 244 448, 214 444, 210 462 C 206 480, 236 486, 260 474 Z" fill="#C73E3A" />
        <path d="M260 470 C 276 448, 306 444, 310 462 C 314 480, 284 486, 260 474 Z" fill="#C73E3A" />
        <rect x="251" y="462" width="18" height="18" rx="6" fill="#A8302D" />
      </g>;
    case "crescent":
      return <g><path d="M276 18 A 30 30 0 1 0 276 78 A 24 24 0 1 1 276 18 Z" fill="#F2C46D" transform="translate(-16 -6)" /><path d="M300 34 l3 8 8 1 -6 5 2 8 -7 -4 -7 4 2 -8 -6 -5 8 -1 z" fill="#F2C46D" /></g>;
    case "heart":
      return <path d="M260 500 C 230 478, 214 462, 222 446 C 230 430, 252 434, 260 450 C 268 434, 290 430, 298 446 C 306 462, 290 478, 260 500 Z" fill="#D7263D" stroke="#FAF6F0" strokeWidth="4" />;
    case "flower":
      return <g transform="translate(260 476)">{[0, 72, 144, 216, 288].map((r) => <ellipse key={r} cx="0" cy="-16" rx="10" ry="16" fill="#F3C6D3" transform={`rotate(${r})`} />)}<circle r="9" fill="#F8E08E" /></g>;
    case "shield":
      return <g transform="translate(260 474)"><ellipse rx="16" ry="30" fill="#BB1E2D" stroke="#1B1B1B" strokeWidth="5" /><path d="M-16 0 h32" stroke="#FAF6F0" strokeWidth="3" /><path d="M-30 -30 L 30 30 M30 -30 L -30 30" stroke="#FAF6F0" strokeWidth="4" strokeLinecap="round" opacity=".9" /></g>;
    case "star":
      return <path d="M260 446 l8 22 23 1 -18 14 6 22 -19 -13 -19 13 6 -22 -18 -14 23 -1 z" fill="#FAF6F0" stroke="#F2C46D" strokeWidth="3" />;
    default:
      return null;
  }
}

function Decoration({ season }: { season: CmsSeason }) {
  const p = PALETTES[season.theme] ?? PALETTES.brand;
  return (
    <div className="seasonal-ring">
      <svg aria-hidden="true" viewBox="0 0 520 520">
        <circle cx="260" cy="260" r="236" fill="none" stroke={p.glow} strokeWidth="44" />
        <g className="seasonal-spin">
          <circle cx="260" cy="260" r="210" fill="none" stroke={p.leafDark} strokeWidth="30" strokeDasharray="22 9" strokeLinecap="round" />
          <circle cx="260" cy="260" r="210" fill="none" stroke={p.leaf} strokeWidth="16" strokeDasharray="14 17" strokeDashoffset="8" strokeLinecap="round" />
          <circle cx="260" cy="260" r="230" fill="none" stroke={p.leafLight} strokeWidth="10" strokeDasharray="8 26" strokeLinecap="round" />
          <circle cx="260" cy="260" r="190" fill="none" stroke={p.leafInner} strokeWidth="10" strokeDasharray="8 22" strokeDashoffset="12" strokeLinecap="round" />
        </g>
        <circle className="seasonal-tw1" cx="260" cy="260" r="210" fill="none" stroke={p.light1} strokeWidth="9" strokeDasharray="0 44" strokeLinecap="round" />
        <circle className="seasonal-tw2" cx="260" cy="260" r="210" fill="none" stroke={p.light2} strokeWidth="7" strokeDasharray="0 44" strokeDashoffset="22" strokeLinecap="round" />
        <circle className="seasonal-tw3" cx="260" cy="260" r="232" fill="none" stroke={p.light3} strokeWidth="5" strokeDasharray="0 61" strokeLinecap="round" />
        <circle cx="260" cy="260" r="168" fill="#FAF6F0" />
        <circle cx="260" cy="260" r="158" fill="none" stroke="#EFE7DC" strokeWidth="2" strokeDasharray="2 6" />
        <Ornament kind={p.ornament} />
      </svg>
      <div className="seasonal-badge">
        <svg aria-hidden="true" width="34" height="34" viewBox="0 0 24 24" fill={p.accent === "#B9DDB0" ? "#1E8F57" : p.accent}><path d="M12 1.5l2.4 6.9 7.3.2-5.8 4.5 2.1 7-6-4.2-6 4.2 2.1-7L2.3 8.6l7.3-.2z" /></svg>
        {season.badgeTop && <p className="seasonal-badge-top"><Md text={season.badgeTop} /></p>}
        {season.badgeTitle && <p className="seasonal-badge-title"><Md text={season.badgeTitle} /></p>}
        {season.badgeNote && <p className="seasonal-badge-note"><Md text={season.badgeNote} /></p>}
      </div>
      <svg aria-hidden="true" className="seasonal-spark s1 seasonal-tw2" viewBox="0 0 24 24" fill={p.light1}><path d="M12 0l2.6 9.4L24 12l-9.4 2.6L12 24l-2.6-9.4L0 12l9.4-2.6z" /></svg>
      <svg aria-hidden="true" className="seasonal-spark s2 seasonal-tw1" viewBox="0 0 24 24" fill="#FAF6F0"><path d="M12 0l2.6 9.4L24 12l-9.4 2.6L12 24l-2.6-9.4L0 12l9.4-2.6z" /></svg>
      <svg aria-hidden="true" className="seasonal-spark s3 seasonal-tw3" viewBox="0 0 24 24" fill={p.accent}><path d="M12 0l2.6 9.4L24 12l-9.4 2.6L12 24l-2.6-9.4L0 12l9.4-2.6z" /></svg>
    </div>
  );
}


/* The festive scene: the tree photo with animated light on top. Positions are pixels in the 966×710 image. */
const SCENE_W = 966, SCENE_H = 710;
const at = (x: number, y: number) => ({ left: `${(x / SCENE_W) * 100}%`, top: `${(y / SCENE_H) * 100}%` });
const TREE_LIGHTS: [number, number][] = [[435, 200], [477, 198], [536, 154], [452, 276], [544, 273], [357, 307], [399, 309], [479, 345], [598, 335], [366, 334], [511, 353], [387, 420], [343, 406], [314, 420], [472, 447], [246, 492], [329, 494], [305, 512], [347, 511], [260, 514], [183, 515], [792, 501], [540, 220], [420, 380], [560, 400]];
const BOKEH: [number, number, number][] = [[818, 107, 46], [930, 32, 34], [934, 205, 40], [866, 292, 48], [916, 310, 36], [826, 312, 44], [958, 80, 30]];
const SPARKS: [number, number, number][] = [[486, 63, 0], [420, 30, 1.1], [552, 36, 2.2], [446, 104, 3.1], [530, 98, 1.7]];

function Spark({ className, style }: { className: string; style?: React.CSSProperties }) {
  return <svg aria-hidden="true" className={className} style={style} viewBox="0 0 24 24"><path d="M12 0c.6 6.6 5.4 11.4 12 12-6.6.6-11.4 5.4-12 12-.6-6.6-5.4-11.4-12-12 6.6-.6 11.4-5.4 12-12z" fill="currentColor" /></svg>;
}

function FestiveScene() {
  return (
    <div className="festive-scene" aria-hidden="true">
      <div className="festive-frame">
        <img src="/seasons/festive-scene.webp" alt="" width={SCENE_W} height={SCENE_H} decoding="async" fetchPriority="high" />
        <div className="festive-star" style={at(486, 63)}>
          <span className="festive-star-glow" />
          <span className="festive-star-rays" />
          <span className="festive-star-flare" />
          <span className="festive-star-core" />
        </div>
        {SPARKS.map(([x, y, d], i) => <Spark key={i} className="festive-spark" style={{ ...at(x, y), animationDelay: `${d}s`, ["--s" as string]: i === 0 ? "34px" : "16px" }} />)}
        {TREE_LIGHTS.map(([x, y], i) => <span key={i} className="festive-light" style={{ ...at(x, y), animationDelay: `${(i * 0.37) % 2.6}s`, animationDuration: `${1.8 + (i % 5) * 0.45}s` }} />)}
        {BOKEH.map(([x, y, r], i) => <span key={i} className="festive-bokeh" style={{ ...at(x, y), width: r, height: r, animationDelay: `${i * 0.9}s` }} />)}
        <span className="festive-lantern" style={at(704, 596)} />
      </div>
    </div>
  );
}

const SNOW = Array.from({ length: 26 }, (_, i) => ({ left: (i * 37.3) % 100, size: 2 + (i % 4), delay: (i * 1.31) % 14, dur: 11 + (i % 6) * 2.2, drift: ((i % 5) - 2) * 14 }));

function FestiveAtmosphere() {
  return <>
    <div className="festive-snow" aria-hidden="true">
      {SNOW.map((f, i) => <i key={i} style={{ left: `${f.left}%`, width: f.size, height: f.size, animationDelay: `-${f.delay}s`, animationDuration: `${f.dur}s`, ["--drift" as string]: `${f.drift}px` }} />)}
    </div>
    <div className="festive-edge-bokeh" aria-hidden="true"><i /><i /><i /><i /><i /></div>
    <svg aria-hidden="true" className="festive-wave" viewBox="0 0 1440 140" preserveAspectRatio="none">
      <defs>
        <linearGradient id="festive-wave-fill" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#0E5A3B" /><stop offset=".45" stopColor="#1E9D5F" /><stop offset="1" stopColor="#33CC7A" />
        </linearGradient>
        <linearGradient id="festive-wave-shine" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#33CC7A" stopOpacity="0" /><stop offset=".5" stopColor="#5FE09A" stopOpacity=".9" /><stop offset="1" stopColor="#7DF0B2" stopOpacity=".6" />
        </linearGradient>
      </defs>
      <path fill="url(#festive-wave-fill)" opacity=".9" d="M0 70 C 260 120 560 140 860 118 S 1280 58 1440 24 L 1440 140 L 0 140 Z">
        <animate attributeName="d" dur="9s" repeatCount="indefinite" calcMode="spline" keySplines=".45 0 .55 1;.45 0 .55 1"
          values="M0 70 C 260 120 560 140 860 118 S 1280 58 1440 24 L 1440 140 L 0 140 Z;M0 80 C 280 128 600 132 880 110 S 1290 48 1440 32 L 1440 140 L 0 140 Z;M0 70 C 260 120 560 140 860 118 S 1280 58 1440 24 L 1440 140 L 0 140 Z" />
      </path>
      <path className="festive-wave-line" fill="none" stroke="url(#festive-wave-shine)" strokeWidth="3" strokeLinecap="round" d="M0 70 C 260 120 560 140 860 118 S 1280 58 1440 24" />
      <path fill="#04223A" d="M0 112 C 300 150 640 150 960 138 S 1340 110 1440 100 L 1440 140 L 0 140 Z" opacity=".85" />
    </svg>
  </>;
}

function Holly() {
  return <svg aria-hidden="true" className="festive-holly" viewBox="0 0 90 70">
    <path d="M40 40 C 30 30 22 30 14 22 C 18 20 16 14 10 12 C 18 8 22 2 24 0 C 28 8 34 8 38 6 C 36 14 40 20 46 22 C 42 28 44 34 40 40 Z" fill="#1E9D5F" />
    <path d="M30 22 L 40 38" stroke="#0E5A3B" strokeWidth="1.6" strokeLinecap="round" />
    <path d="M44 38 C 52 28 60 26 64 16 C 66 20 72 20 76 16 C 76 24 82 30 88 32 C 80 34 78 40 80 46 C 72 42 66 44 62 50 C 60 44 52 40 44 38 Z" fill="#33CC7A" />
    <path d="M48 38 L 74 26" stroke="#1E9D5F" strokeWidth="1.6" strokeLinecap="round" />
    <circle cx="38" cy="48" r="7" fill="#D7263D" /><circle cx="50" cy="52" r="6.5" fill="#B81E33" /><circle cx="40" cy="60" r="6.5" fill="#E2384D" />
    <circle cx="36" cy="46" r="2" fill="#FFB3BE" opacity=".8" /><circle cx="48" cy="50" r="1.8" fill="#FFB3BE" opacity=".7" />
  </svg>;
}

function Underline() {
  return <svg aria-hidden="true" className="festive-underline" viewBox="0 0 300 20" preserveAspectRatio="none">
    <path d="M4 15 C 70 4 200 2 296 12" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
  </svg>;
}

/** The season the homepage hero should show, if it replaces the hero. */
export function useActiveSeason(serverNow?: number) {
  const season = useSeason(serverNow);
  return season && season.heroEnabled ? season : null;
}

export default function SeasonalHero({ season }: { season: CmsSeason }) {
  const p = PALETTES[season.theme] ?? PALETTES.brand;
  const primary = safeCmsHref(season.primaryHref);
  const secondary = safeCmsHref(season.secondaryHref);
  const festive = season.theme === "festive";
  return (
    <section className={`seasonal-hero seasonal-${season.theme}${festive ? " seasonal-scene" : ""}`} id="hero" aria-labelledby="hero-title">
      {festive && <FestiveAtmosphere />}
      {!festive && <svg aria-hidden="true" className="seasonal-lights" viewBox="0 0 1440 60" preserveAspectRatio="none">
        <path d="M0 6 Q 180 44 360 14 T 720 16 T 1080 14 T 1440 8" fill="none" stroke="rgba(250,246,240,.22)" strokeWidth="1.5" />
        <g className="seasonal-tw1" fill={p.light1}>{[[60, 19], [250, 28], [470, 20], [690, 16], [910, 24], [1130, 19], [1350, 13]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="3.5" />)}</g>
        <g className="seasonal-tw2" fill={p.accent}>{[[150, 27], [360, 15], [580, 22], [800, 21], [1020, 16], [1240, 20]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="3.5" />)}</g>
      </svg>}
      <div className="seasonal-inner">
        <div className="seasonal-copy" data-motion="rise">
          {season.kicker && <p className="seasonal-kicker">
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={p.light1} strokeWidth="2" strokeLinecap="round"><path d="M12 2v6M12 16v6M2 12h6M16 12h6M5 5l3.5 3.5M15.5 15.5L19 19M19 5l-3.5 3.5M8.5 15.5L5 19" /></svg>
            <Md text={season.kicker} />
          </p>}
          <h1 id="hero-title">{season.headline && <><span className="seasonal-line1"><Md text={season.headline} />{festive && <Holly />}</span><br /></>}{season.highlight && <em style={{ color: p.accent }}><Md text={season.highlight} />{festive && <Underline />}</em>}</h1>
          {season.body && <p className="seasonal-lead"><Md text={season.body} /></p>}
          {(primary || secondary) && <div className="seasonal-actions">
            {primary && season.primaryLabel && <Link className="seasonal-btn seasonal-btn-primary" href={primary}><Md text={season.primaryLabel} />
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg></Link>}
            {secondary && season.secondaryLabel && <a className="seasonal-btn seasonal-btn-ghost" href={secondary}><Md text={season.secondaryLabel} /></a>}
          </div>}
          {(season.noticeTitle || season.noticeBody) && <div className="seasonal-notice">
            <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={p.light1} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></svg>
            <p>{season.noticeTitle && <strong><Md text={season.noticeTitle} /> </strong>}<span className="seasonal-notice-body"><Md text={season.noticeBody} /></span></p>
          </div>}
        </div>
        {festive ? <FestiveScene /> : <Decoration season={season} />}
      </div>
      {!festive && <div className="seasonal-strip">
        <p className="seasonal-strip-quote">Good things happen when people come together.</p>
        <p className="seasonal-strip-tag">#TheGatheringAndCo</p>
      </div>}
    </section>
  );
}
