import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { FARBEN, SCHRIFT } from '../brand';
import { GrafikName, Szene } from '../types';
import { Gehirn } from './Gehirn';
import { ab, ausschlag, betonungsZeit, wortStart, zucken } from './momente';

// Linien-Grafiken im Logo-Stil: runde Enden, einheitliche Strichstärke.
// Regel: Jede Grafik zeichnet sich erst selbst und bewegt sich danach DAUERHAFT weiter
// (Impulse, Pulsieren, Fließen) – es gibt keinen Moment, in dem das Bild still steht.
// Neue Grafiken hier ergänzen und in types.ts bei GrafikName eintragen.

const useZeit = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return { frame, fps, t: frame / fps };
};

const useZeichnen = (dauerSek = 1.2, startSek = 0.1) => {
  const { frame, fps } = useZeit();
  return interpolate(frame, [startSek * fps, (startSek + dauerSek) * fps], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
};

const SVG: React.FC<{ groesse: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ groesse, children, style }) => (
  <svg width={groesse} height={groesse} viewBox="0 0 200 200" fill="none" strokeLinecap="round" strokeLinejoin="round" style={{ overflow: 'visible', ...style }}>
    {children}
  </svg>
);

const HERZ = 'M100 160 C60 130 36 106 36 80 C36 60 52 46 70 46 C84 46 94 54 100 64 C106 54 116 46 130 46 C148 46 164 60 164 80 C164 106 140 130 100 160 Z';

// Gefühl, das ansteigt und weiterfließt
const Welle: React.FC<{ groesse: number }> = ({ groesse }) => {
  const { t } = useZeit();
  const p = useZeichnen(1.2);
  const anstieg = interpolate(t, [0, 3], [0.55, 1], { extrapolateRight: 'clamp' });
  const punkte: [number, number][] = [];
  for (let x = 20; x <= 180; x += 2) {
    const amp = (4 + ((x - 20) / 160) ** 1.6 * 52) * anstieg;
    const y = 110 - amp * Math.sin((x - 20) / 9 - t * 4);
    punkte.push([x, y]);
  }
  const ende = punkte[punkte.length - 1];
  return (
    <SVG groesse={groesse}>
      <line x1="20" y1="172" x2="180" y2="172" stroke={FARBEN.neben} strokeWidth={5} opacity={0.5} />
      <polyline
        points={punkte.map(([x, y]) => `${x},${y.toFixed(1)}`).join(' ')}
        stroke={FARBEN.akzent}
        strokeWidth={7}
        pathLength={1}
        strokeDasharray={1}
        strokeDashoffset={1 - p}
      />
      <g opacity={p >= 1 ? 1 : 0}>
        <circle cx={ende[0]} cy={ende[1]} r={14} fill={FARBEN.highlight} opacity={0.25} />
        <circle cx={ende[0]} cy={ende[1]} r={7} fill={FARBEN.highlight} />
      </g>
    </SVG>
  );
};

// Sprechblase, in der die Worte „hängen“
const Sprechblase: React.FC<{ groesse: number }> = ({ groesse }) => {
  const { t, frame, fps } = useZeit();
  const p = useZeichnen(0.9);
  const schweben = Math.sin(t * 2) * 4;
  return (
    <SVG groesse={groesse}>
      <g transform={`translate(0 ${schweben})`}>
        <path
          d="M40 50 H160 Q176 50 176 66 V122 Q176 138 160 138 H92 L64 164 L70 138 H40 Q24 138 24 122 V66 Q24 50 40 50 Z"
          stroke={FARBEN.neben}
          strokeWidth={7}
          pathLength={1}
          strokeDasharray={1}
          strokeDashoffset={1 - p}
        />
        {[0, 1, 2].map((i) => {
          const da = spring({ frame: frame - (0.9 + i * 0.15) * fps, fps, config: { damping: 12 } });
          const huepfen = Math.max(0, Math.sin(2 * Math.PI * (t * 1.4 - i * 0.18))) * 12;
          return <circle key={i} cx={70 + i * 30} cy={94 - huepfen * da} r={9 * da} fill={FARBEN.akzent} />;
        })}
      </g>
    </SVG>
  );
};

// Herz mit Doppelschlag und Ringen, die nach außen laufen
const Herz: React.FC<{ groesse: number }> = ({ groesse }) => {
  const { t } = useZeit();
  const p = useZeichnen(1.1);
  const takt = t % 1;
  const schlag = Math.exp(-((takt - 0.05) ** 2) / 0.002) + 0.7 * Math.exp(-((takt - 0.3) ** 2) / 0.002);
  const fertig = p >= 1 ? 1 : 0;
  const skala = 1 + 0.08 * schlag * fertig;
  const ringe = [0, 0.5].map((v) => ((t + v) % 1));
  return (
    <SVG groesse={groesse}>
      {fertig
        ? ringe.map((r, i) => (
            <path
              key={i}
              d={HERZ}
              stroke={FARBEN.akzent}
              strokeWidth={4}
              opacity={(1 - r) * 0.5}
              transform={`translate(100 105) scale(${1 + r * 0.6}) translate(-100 -105)`}
            />
          ))
        : null}
      <g transform={`translate(100 105) scale(${skala}) translate(-100 -105)`}>
        <path d={HERZ} stroke={FARBEN.akzent} strokeWidth={7} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
      </g>
    </SVG>
  );
};

// Gehirn mit markiertem Stirnhirn (der „Bremse“)
const GehirnVorne: React.FC<{ groesse: number }> = ({ groesse }) => {
  const { t, frame, fps } = useZeit();
  const p = useZeichnen(1.3);
  const leuchten = interpolate(frame, [1.3 * fps, 1.8 * fps], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const puls = 0.5 + 0.5 * Math.sin(t * Math.PI * 1.4);
  return (
    <Gehirn groesse={groesse} fortschritt={p} impulse anzahlImpulse={4}>
      <ellipse
        cx="100"
        cy="60"
        rx={54 + puls * 8}
        ry={26 + puls * 4}
        stroke={FARBEN.highlight}
        strokeWidth={5}
        strokeDasharray="10 12"
        strokeDashoffset={-t * 30}
        opacity={leuchten}
      />
    </Gehirn>
  );
};

const GehirnGross: React.FC<{ groesse: number }> = ({ groesse }) => {
  const p = useZeichnen(1.3);
  return <Gehirn groesse={groesse} fortschritt={p} impulse />;
};

// Handy mit endlosem Feed und wischendem Daumen
const Handy: React.FC<{ groesse: number }> = ({ groesse }) => {
  const { t } = useZeit();
  const p = useZeichnen(0.9);
  const da = p >= 1 ? 1 : 0;
  const versatz = (t * 46) % 42;
  const wisch = (t % 0.9) / 0.9;
  return (
    <SVG groesse={groesse}>
      <defs>
        <clipPath id="bildschirm">
          <rect x="70" y="34" width="60" height="132" rx="6" />
        </clipPath>
      </defs>
      <g clipPath="url(#bildschirm)" opacity={da}>
        {Array.from({ length: 5 }).map((_, i) => {
          const y = 36 + i * 42 - versatz;
          return (
            <g key={i}>
              <rect x="74" y={y} width="52" height="34" rx="6" stroke={FARBEN.akzent} strokeWidth={4} />
              <line x1="82" y1={y + 24} x2={i % 2 ? 104 : 114} y2={y + 24} stroke={FARBEN.neben} strokeWidth={4} opacity={0.7} />
            </g>
          );
        })}
      </g>
      <rect x="62" y="20" width="76" height="160" rx="16" stroke={FARBEN.neben} strokeWidth={7} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
      <line x1="90" y1="27" x2="110" y2="27" stroke={FARBEN.neben} strokeWidth={4} opacity={p} />
      <g opacity={da * Math.sin(Math.PI * wisch)}>
        <circle cx={156} cy={150 - wisch * 80} r={14} fill={FARBEN.highlight} opacity={0.25} />
        <circle cx={156} cy={150 - wisch * 80} r={7} fill={FARBEN.highlight} />
      </g>
    </SVG>
  );
};


// ---------------------------------------------------------------------------
// Grafiken, die auf gesprochene Wörter reagieren (Zeitpunkte aus momente.ts).
// Welches Wort welche Reaktion auslöst, steht optional in der Folgen-JSON bei `momente`.

type GrafikProps = { groesse: number; szene?: Szene; versatz?: number };

/**
 * Zeitpunkt (Sekunden ab Start der Grafik) des k-ten Ereignisses:
 * 1. Wort aus `szene.momente[k]`, 2. sonst das erste gesprochene Wort aus `standard`,
 * 3. sonst für das erste Ereignis das Highlight bzw. `betonung` der Szene.
 * `versatz`: um so viele Sekunden startet die Grafik nach dem Szenenbeginn.
 */
const ereignis = (szene: Szene | undefined, versatz: number, k: number, ...standard: string[]): number | null => {
  if (!szene) return null;
  const roh = (() => {
    const eigen = wortStart(szene, szene.momente?.[k]);
    if (eigen !== null) return eigen;
    for (const w of standard) {
      const z = wortStart(szene, w);
      if (z !== null) return z;
    }
    return k === 0 ? betonungsZeit(szene) : null;
  })();
  return roh === null ? null : roh - versatz;
};

// Keks: zeichnet sich, zerbricht beim Schlüsselwort in zwei Hälften, Krümel fallen.
const KEKS_LINKS = 'M100 40 A60 60 0 0 0 102 160 L96 140 L108 120 L94 100 L106 80 L92 62 Z';
const KEKS_RECHTS = 'M100 40 A60 60 0 0 1 102 160 L96 140 L108 120 L94 100 L106 80 L92 62 Z';
const STUECKE_LINKS: [number, number][] = [[72, 82], [66, 112], [82, 136]];
const STUECKE_RECHTS: [number, number][] = [[128, 76], [134, 108], [118, 138]];
const KRUEMEL: [number, number, number][] = [[-14, 0, 4], [10, 0.08, 5], [-4, 0.15, 3.5], [18, 0.05, 3], [-22, 0.12, 3]];

const Keks: React.FC<GrafikProps> = ({ groesse, szene, versatz = 0 }) => {
  const { t } = useZeit();
  const p = useZeichnen(1);
  const bruch = ereignis(szene, versatz, 0, 'zerbrochen') ?? 1.2;
  const unter = ereignis(szene, versatz, 1, 'Welt');
  const auf = ab(t, bruch, 0.35);
  const sinken = ab(t, unter, 0.6);
  const wackeln = Math.sin(t * 3) * 1.5;
  const stuecke = (liste: [number, number][]) =>
    liste.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={6} fill={FARBEN.akzent} />);
  if (t < bruch) {
    return (
      <SVG groesse={groesse} style={{ transform: `rotate(${wackeln}deg)` }}>
        <circle cx="100" cy="100" r="60" stroke={FARBEN.neben} strokeWidth={7} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
        <g opacity={p}>{stuecke([...STUECKE_LINKS, ...STUECKE_RECHTS])}</g>
      </SVG>
    );
  }
  const dx = 16 * auf + 6 * sinken;
  const dy = 14 * sinken;
  const dreh = 9 * auf + 8 * sinken;
  return (
    <SVG groesse={groesse} style={{ transform: `rotate(${zucken(t, bruch, 4)}deg)` }}>
      <g transform={`translate(${-dx} ${dy}) rotate(${-dreh} 100 160)`}>
        <path d={KEKS_LINKS} stroke={FARBEN.neben} strokeWidth={7} />
        {stuecke(STUECKE_LINKS)}
      </g>
      <g transform={`translate(${dx} ${dy}) rotate(${dreh} 102 160)`}>
        <path d={KEKS_RECHTS} stroke={FARBEN.neben} strokeWidth={7} />
        {stuecke(STUECKE_RECHTS)}
      </g>
      {KRUEMEL.map(([x, verz, r], i) => {
        const z = Math.max(0, t - bruch - verz);
        const y = 120 + 90 * z * z + 25 * z;
        return y < 196 ? <circle key={i} cx={100 + x * (1 + z)} cy={y} r={r} fill={FARBEN.akzent} /> : null;
      })}
    </SVG>
  );
};

// Zwei Figuren: Erwachsener legt den Arm um ein Kind. Über ihnen erscheint ein Herz,
// das bei jedem Schlüsselwort schlägt (z. B. „ruhig bleiben“, „benennen“, „da sein“).
const Zusammen: React.FC<GrafikProps> = ({ groesse, szene, versatz = 0 }) => {
  const { t } = useZeit();
  const p = useZeichnen(1.4);
  const arm = interpolate(t, [1.2, 1.8], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const herzAuf = ereignis(szene, versatz, 0, 'an uns') ?? 1.8;
  const herz = ab(t, herzAuf, 0.4);
  const schlaege = [ereignis(szene, versatz, 1, 'ruhig'), ereignis(szene, versatz, 2, 'benennen'), ereignis(szene, versatz, 3, 'da sein')];
  const schlag = Math.max(ausschlag(t, herzAuf, 0.6), ...schlaege.map((s) => ausschlag(t, s, 0.6)));
  const atmen = Math.sin(t * 2) * 1.5;
  const strich = (farbe: string, d: string) => (
    <path d={d} stroke={farbe} strokeWidth={7} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
  );
  return (
    <SVG groesse={groesse}>
      <g transform={`translate(0 ${atmen * 0.5})`}>
        <circle cx="76" cy="70" r="17" stroke={FARBEN.neben} strokeWidth={7} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
        {strich(FARBEN.neben, 'M46 178 C46 128 56 102 76 102 C96 102 106 128 106 178')}
      </g>
      <g transform={`translate(0 ${atmen})`}>
        <circle cx="140" cy="112" r="13" stroke={FARBEN.akzent} strokeWidth={7} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
        {strich(FARBEN.akzent, 'M118 178 C118 150 126 134 140 134 C154 134 162 150 162 178')}
      </g>
      <path
        d="M98 122 C112 112 128 116 134 136"
        stroke={FARBEN.neben}
        strokeWidth={7}
        pathLength={1}
        strokeDasharray={1}
        strokeDashoffset={1 - arm}
      />
      <g transform={`translate(110 34) scale(${0.28 * herz * (1 + 0.25 * schlag)}) translate(-100 -105)`} opacity={herz}>
        <path d={HERZ} stroke={FARBEN.akzent} strokeWidth={22} fill={schlag > 0.3 ? FARBEN.akzent : 'none'} />
      </g>
    </SVG>
  );
};

// Spielautomat: Beim ersten Ereignis wird der Hebel gezogen und die Walzen drehen.
// Sie halten nacheinander an, die letzte genau beim zweiten Ereignis – drei Herzen, Gewinn, es blinkt.
// Beim dritten Ereignis wird der Hebel erneut gezogen (das Spiel geht immer weiter).
const ZELLE = 40;
const WALZEN_X = [62, 90, 118];
const SYMBOLE = ['kreis', 'raute', 'herz', 'balken'] as const;

const Symbol: React.FC<{ art: (typeof SYMBOLE)[number]; x: number; y: number }> = ({ art, x, y }) => {
  const farbe = FARBEN.akzent;
  switch (art) {
    case 'kreis':
      return <circle cx={x} cy={y} r={8} stroke={farbe} strokeWidth={5} />;
    case 'raute':
      return <path d={`M${x} ${y - 10} L${x + 9} ${y} L${x} ${y + 10} L${x - 9} ${y} Z`} stroke={farbe} strokeWidth={5} />;
    case 'herz':
      return (
        <g transform={`translate(${x} ${y + 1}) scale(0.16) translate(-100 -105)`}>
          <path d={HERZ} stroke={farbe} strokeWidth={30} fill={farbe} />
        </g>
      );
    default:
      return <line x1={x - 9} y1={y} x2={x + 9} y2={y} stroke={farbe} strokeWidth={6} />;
  }
};

const Spielautomat: React.FC<GrafikProps> = ({ groesse, szene, versatz = 0 }) => {
  const { t } = useZeit();
  const p = useZeichnen(1.1);
  const inhalt = ab(t, 1.0, 0.4);
  const clipId = `walzen-${React.useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const zug1 = ereignis(szene, versatz, 0, 'Hebel') ?? 1.5;
  const gewinn = Math.max(zug1 + 1.2, ereignis(szene, versatz, 1, 'gewinnen') ?? zug1 + 2);
  const zug2 = ereignis(szene, versatz, 2, 'Daumen');

  // Walzen-Stellung als Index in SYMBOLE: [Start, Ziel 1 (Gewinn = 3× herz), Ziel 2 (nach dem zweiten Zug)]
  const ziele = [
    [0, 2, 3],
    [2, 2, 0],
    [1, 2, 1],
  ];
  const position = (r: number) => {
    const stopp1 = gewinn - (2 - r) * 0.35;
    let pos = ziele[r][0];
    const lauf = (von: number, bis: number, start: number, stopp: number) => {
      if (t < start) return null;
      const x = Math.min(1, (t - start) / (stopp - start));
      const runden = 3 + r;
      const weg = ((bis - von + SYMBOLE.length) % SYMBOLE.length) + runden * SYMBOLE.length;
      return von + weg * (1 - (1 - x) ** 3);
    };
    const l1 = lauf(ziele[r][0], ziele[r][1], zug1 + 0.15, stopp1);
    if (l1 !== null) pos = l1;
    if (zug2 !== null) {
      const l2 = lauf(ziele[r][1], ziele[r][2], zug2 + 0.15, zug2 + 1.2 + r * 0.3);
      if (l2 !== null) pos = l2;
    }
    return pos;
  };
  const hebel = Math.max(ausschlag(t, zug1, 0.8), ausschlag(t, zug2, 0.8));
  const blinken = ausschlag(t, gewinn, 1.2);
  const funkeln = ab(t, gewinn, 0.3) * (1 - ab(t, gewinn + 0.9, 0.3));
  const knaufY = 62 + 70 * hebel;

  return (
    <SVG groesse={groesse} style={{ transform: `rotate(${zucken(t, gewinn, 3)}deg)` }}>
      <defs>
        <clipPath id={clipId}>
          <rect x="44" y="80" width="92" height="44" />
        </clipPath>
      </defs>
      <rect x="30" y="50" width="120" height="122" rx="18" stroke={FARBEN.neben} strokeWidth={7} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
      <rect
        x="44"
        y="78"
        width="92"
        height="48"
        rx="10"
        stroke={blinken > 0 ? FARBEN.akzent : FARBEN.neben}
        strokeWidth={5 + 3 * blinken}
        opacity={p}
        style={{ filter: blinken > 0 ? `drop-shadow(0 0 ${14 * blinken}px ${FARBEN.akzent})` : undefined }}
      />
      <line x1="60" y1="150" x2="120" y2="150" stroke={FARBEN.neben} strokeWidth={5} opacity={0.5 * p} />
      <g clipPath={`url(#${clipId})`} opacity={inhalt}>
        {WALZEN_X.map((x, r) => {
          const pos = position(r);
          const basis = Math.floor(pos);
          const rest = pos - basis;
          return [-1, 0, 1, 2].map((k) => {
            const index = (((basis + k) % SYMBOLE.length) + SYMBOLE.length) % SYMBOLE.length;
            return <Symbol key={`${r}-${k}`} art={SYMBOLE[index]} x={x} y={102 + (k - rest) * ZELLE} />;
          });
        })}
      </g>
      {/* Hebel */}
      <g opacity={p}>
        <line x1="150" y1="122" x2="166" y2="122" stroke={FARBEN.neben} strokeWidth={7} />
        <line x1="166" y1="122" x2="166" y2={knaufY} stroke={FARBEN.neben} strokeWidth={7} />
        <circle cx="166" cy={knaufY} r="10" fill={FARBEN.akzent} />
      </g>
      {/* Funkeln beim Gewinn */}
      <g opacity={funkeln} stroke={FARBEN.akzent} strokeWidth={5}>
        {[
          [90, 40, 90, 26],
          [56, 46, 46, 36],
          [124, 46, 134, 36],
        ].map(([x1, y1, x2, y2], i) => (
          <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} />
        ))}
      </g>
    </SVG>
  );
};

// Stoppuhr: läuft ab dem ersten Ereignis (z. B. „Timer“), ein Bogen füllt sich mit.
// Beim zweiten Ereignis (z. B. „Ende“) wird der Knopf gedrückt, sie stoppt und zuckt.
const Stoppuhr: React.FC<GrafikProps> = ({ groesse, szene, versatz = 0 }) => {
  const { t } = useZeit();
  const p = useZeichnen(1.1);
  const start = ereignis(szene, versatz, 0, 'Timer') ?? 1.2;
  const stopp = ereignis(szene, versatz, 1, 'Ende');
  const laufzeit = Math.max(0, Math.min(t, stopp ?? Infinity) - start);
  const winkel = laufzeit * 120; // eine Umdrehung in 3 s
  const fuellung = Math.min(0.999, laufzeit / 9);
  const druck = Math.max(ausschlag(t, start, 0.4), ausschlag(t, stopp, 0.5));
  const gestoppt = ausschlag(t, stopp, 1);
  const r = 58;
  const cx = 100;
  const cy = 112;
  const bogenEnde = (f: number) => {
    const a = f * 2 * Math.PI - Math.PI / 2;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  };
  const [bx, by] = bogenEnde(fuellung);
  const zeiger = (winkel - 90) * (Math.PI / 180);
  return (
    <SVG
      groesse={groesse}
      style={{ transform: `rotate(${zucken(t, stopp, 5)}deg) scale(${1 + 0.06 * gestoppt + 0.02 * Math.sin(t * 2.4)})` }}
    >
      <line x1={cx} y1={52 + 6 * druck} x2={cx} y2={40 + 6 * druck} stroke={FARBEN.neben} strokeWidth={7} opacity={p} />
      <line x1={cx - 12} y1={36 + 6 * druck} x2={cx + 12} y2={36 + 6 * druck} stroke={FARBEN.neben} strokeWidth={7} opacity={p} />
      <line x1="143" y1="70" x2="151" y2="62" stroke={FARBEN.neben} strokeWidth={7} opacity={p} />
      <circle cx={cx} cy={cy} r={r} stroke={FARBEN.neben} strokeWidth={7} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
      {fuellung > 0 ? (
        <path
          d={`M${cx} ${cy - r} A${r} ${r} 0 ${fuellung > 0.5 ? 1 : 0} 1 ${bx.toFixed(2)} ${by.toFixed(2)}`}
          stroke={FARBEN.akzent}
          strokeWidth={7 + 3 * gestoppt}
        />
      ) : null}
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * 2 * Math.PI;
        return (
          <line
            key={i}
            x1={cx + 44 * Math.sin(a)}
            y1={cy - 44 * Math.cos(a)}
            x2={cx + 49 * Math.sin(a)}
            y2={cy - 49 * Math.cos(a)}
            stroke={FARBEN.neben}
            strokeWidth={4}
            opacity={0.5 * p}
          />
        );
      })}
      <g opacity={p}>
        <line x1={cx} y1={cy} x2={cx + 38 * Math.cos(zeiger)} y2={cy + 38 * Math.sin(zeiger)} stroke={FARBEN.akzent} strokeWidth={7} />
        <circle cx={cx} cy={cy} r={7} fill={FARBEN.akzent} />
      </g>
    </SVG>
  );
};

// Turm aus Bauklötzen: Klötze fallen nacheinander ins Bild, der Turm wackelt (gelber Lichtpunkt oben).
// Ereignis 1 (z. B. „umgefallen“): der Turm kippt, die Klötze fallen auseinander.
// Ereignis 2 (z. B. „Ich bin da“): über den Klötzen erscheint ein pulsierendes Herz.
const KLOETZE = [
  // Start (links oben), Ziel nach dem Umfallen, Drehung
  { x: 85, y: 146, zx: 85, zy: 146, dreh: 0 },
  { x: 85, y: 116, zx: 128, zy: 146, dreh: 90 },
  { x: 85, y: 86, zx: 36, zy: 147, dreh: -98 },
  { x: 85, y: 56, zx: 142, zy: 118, dreh: 205 },
];

const Turm: React.FC<GrafikProps> = ({ groesse, szene, versatz = 0 }) => {
  const { t } = useZeit();
  const boden = useZeichnen(0.6);
  const fall = ereignis(szene, versatz, 0, 'umgefallen') ?? 2.5;
  const herzZeit = ereignis(szene, versatz, 1, 'Ich bin da');
  const wackeln = t < fall ? Math.sin(t * 3.2) * (1.2 + Math.min(2.5, t * 0.6)) : 0;
  const herz = ab(t, herzZeit, 0.35);
  const herzPuls = 1 + 0.08 * Math.max(0, Math.sin(t * 6));
  const staub = ausschlag(t, fall + 0.5, 0.5);
  return (
    <SVG groesse={groesse}>
      <line x1="24" y1="178" x2="184" y2="178" stroke={FARBEN.neben} strokeWidth={5} opacity={0.5} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - boden} />
      <g transform={`rotate(${wackeln} 100 178)`}>
        {KLOETZE.map((k, i) => {
          const da = ab(t, 0.25 + i * 0.25, 0.3);
          // Fallen: oberster Klotz zuerst, waagerecht gleichmäßig, senkrecht beschleunigt (Schwerkraft)
          const roh = Math.max(0, Math.min(1, (t - fall - (KLOETZE.length - 1 - i) * 0.06) / 0.5));
          const aufprall = roh >= 1 ? Math.abs(Math.sin((t - fall - 0.5) * 18)) * Math.exp(-(t - fall - 0.5) * 8) * 6 : 0;
          const x = k.x + (k.zx - k.x) * roh;
          const y = k.y + (k.zy - k.y) * roh * roh - aufprall - (1 - da) * 50;
          return (
            <rect
              key={i}
              x={x}
              y={y}
              width="30"
              height="30"
              rx="5"
              stroke={i % 2 ? FARBEN.akzent : FARBEN.neben}
              strokeWidth={6}
              opacity={da}
              transform={`rotate(${k.dreh * roh} ${x + 15} ${y + 15})`}
            />
          );
        })}
        {t < fall ? (
          <g opacity={ab(t, 1.2, 0.3)}>
            <circle cx="100" cy="44" r={12} fill={FARBEN.highlight} opacity={0.25 + 0.1 * Math.sin(t * 5)} />
            <circle cx="100" cy="44" r="6" fill={FARBEN.highlight} />
          </g>
        ) : null}
      </g>
      <g opacity={staub} stroke={FARBEN.neben} strokeWidth={4}>
        <line x1="34" y1="170" x2="22" y2="162" />
        <line x1="166" y1="170" x2="180" y2="160" />
        <line x1="100" y1="168" x2="100" y2="156" />
      </g>
      {herz > 0 ? (
        <g transform={`translate(100 74) scale(${0.3 * herz * herzPuls}) translate(-100 -105)`} opacity={herz}>
          <path d={HERZ} stroke={FARBEN.akzent} strokeWidth={20} fill={FARBEN.akzent} />
          <circle cx="152" cy="52" r="16" fill={FARBEN.highlight} />
        </g>
      ) : null}
    </SVG>
  );
};

// Scheinwerfer: Lampe mit gelbem Lichtpunkt, Lichtkegel schwenkt leicht und flackert, mittendrin eine Figur.
// Ereignis 1 (Standard „Scheinwerfer“ bzw. Highlight): der Kegel blitzt hell auf.
const Scheinwerfer: React.FC<GrafikProps> = ({ groesse, szene, versatz = 0 }) => {
  const { t } = useZeit();
  const p = useZeichnen(0.9);
  const an = ab(t, 0.7, 0.25);
  const blitz = ausschlag(t, ereignis(szene, versatz, 0, 'Scheinwerfer'), 0.7);
  const schwenk = Math.sin(t * 1.2) * 5;
  const flackern = 0.1 + 0.04 * Math.sin(t * 9) + 0.03 * Math.sin(t * 23) + 0.2 * blitz;
  return (
    <SVG groesse={groesse}>
      <ellipse cx={100 + schwenk * 2.2} cy="174" rx={44} ry={8} stroke={FARBEN.akzent} strokeWidth={5} opacity={0.6 * an} />
      <g transform={`rotate(${schwenk} 100 44)`}>
        <path d="M86 46 L48 172 L152 172 L114 46 Z" fill={FARBEN.akzent} opacity={flackern * an} />
        <line x1="86" y1="46" x2="48" y2="172" stroke={FARBEN.akzent} strokeWidth={5} opacity={0.8 * an} />
        <line x1="114" y1="46" x2="152" y2="172" stroke={FARBEN.akzent} strokeWidth={5} opacity={0.8 * an} />
      </g>
      {/* Figur im Licht */}
      <g opacity={an} transform={`translate(${schwenk * 1.6} ${Math.sin(t * 2.4) * 1.5})`}>
        <circle cx="100" cy="122" r="11" stroke={FARBEN.neben} strokeWidth={6} />
        <path d="M80 170 C80 148 88 138 100 138 C112 138 120 148 120 170" stroke={FARBEN.neben} strokeWidth={6} />
      </g>
      {/* Lampe */}
      <path d="M80 18 H120 L114 44 H86 Z" stroke={FARBEN.neben} strokeWidth={6} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
      <line x1="100" y1="18" x2="100" y2="6" stroke={FARBEN.neben} strokeWidth={6} opacity={p} />
      <circle cx="100" cy="46" r={13 + 6 * blitz} fill={FARBEN.highlight} opacity={(0.25 + 0.3 * blitz) * an} />
      <circle cx="100" cy="46" r="6" fill={FARBEN.highlight} opacity={an} />
    </SVG>
  );
};

// Kreisdiagramm: Ereignis 1 (z. B. „Hälfte“) füllt 50 %, Ereignis 2 (z. B. „Viertel“) schrumpft auf 25 %.
// Die Schätzung bleibt danach gestrichelt sichtbar, damit man den Unterschied sieht.
const Torte: React.FC<GrafikProps> = ({ groesse, szene, versatz = 0 }) => {
  const { t } = useZeit();
  const p = useZeichnen(1);
  const e1 = ereignis(szene, versatz, 0, 'Hälfte');
  const e2 = ereignis(szene, versatz, 1, 'Viertel');
  const anteil = 0.5 * ab(t, e1, 0.5) - 0.25 * ab(t, e2, 0.6);
  const cx = 100;
  const cy = 98;
  const r = 62;
  const punkt = (f: number, rr = r) => {
    const a = f * 2 * Math.PI - Math.PI / 2;
    return [cx + rr * Math.cos(a), cy + rr * Math.sin(a)];
  };
  const sektor = (f: number) => {
    if (f <= 0.001) return '';
    const [x, y] = punkt(f);
    return `M${cx} ${cy} L${cx} ${cy - r} A${r} ${r} 0 ${f > 0.5 ? 1 : 0} 1 ${x.toFixed(2)} ${y.toFixed(2)} Z`;
  };
  const [lx, ly] = punkt(anteil, r);
  const puls = 1 + 0.03 * Math.sin(t * 3);
  const zahl = e2 !== null && t >= e2 ? '25 %' : e1 !== null && t >= e1 ? '50 %' : '';
  const zahlPop = Math.max(ausschlag(t, e1, 0.5), ausschlag(t, e2, 0.5));
  return (
    <SVG groesse={groesse}>
      <g transform={`translate(${cx} ${cy}) scale(${puls}) translate(${-cx} ${-cy})`}>
        <circle cx={cx} cy={cy} r={r} stroke={FARBEN.neben} strokeWidth={7} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
        {e2 !== null && t >= e2 ? <path d={sektor(0.5)} stroke={FARBEN.neben} strokeWidth={4} strokeDasharray="8 10" opacity={0.6} /> : null}
        {anteil > 0.001 ? <path d={sektor(anteil)} fill={FARBEN.akzent} stroke={FARBEN.akzent} strokeWidth={5} /> : null}
        {anteil > 0.001 ? (
          <>
            <circle cx={lx} cy={ly} r="13" fill={FARBEN.highlight} opacity={0.25} />
            <circle cx={lx} cy={ly} r="6" fill={FARBEN.highlight} />
          </>
        ) : null}
      </g>
      {zahl ? (
        <text x={cx} y="192" textAnchor="middle" fontFamily="Nunito, sans-serif" fontWeight={800} fontSize={30 * (1 + 0.25 * zahlPop)} fill={FARBEN.text}>
          {zahl}
        </text>
      ) : null}
    </SVG>
  );
};

// Figur läuft auf der Stelle, vor ihr ein Stein (gelber Lichtpunkt). Ereignis 1 (z. B. „stolperst“): sie stolpert.
// Danach schwebt eine Gedankenwolke mit dem Stein über ihr. Ereignis 2 (z. B. „vergessen“): die Wolke zerplatzt.
const Stolpern: React.FC<GrafikProps> = ({ groesse, szene, versatz = 0 }) => {
  const { t } = useZeit();
  const p = useZeichnen(0.9);
  const stolper = ereignis(szene, versatz, 0, 'stolperst') ?? 1.5;
  const weg = ereignis(szene, versatz, 1, 'vergessen');
  const kipp = ausschlag(t, stolper, 1.1);
  const schritt = Math.sin(t * 7) * 20 * (1 - kipp);
  const dreh = 38 * kipp + zucken(t, stolper, 4);
  const wolke = ab(t, stolper + 0.7, 0.4) * (1 - ab(t, weg, 0.25));
  const puff = ausschlag(t, weg, 0.6);
  const staub = ausschlag(t, stolper + 0.15, 0.6);
  const bein = (w: number) => {
    const a = (w * Math.PI) / 180;
    return { x2: 82 + Math.sin(a) * 44, y2: 126 + Math.cos(a) * 44 };
  };
  const arm = (w: number) => {
    const a = ((w + 30) * Math.PI) / 180;
    return { x2: 82 + Math.sin(a) * 26, y2: 96 + Math.cos(a) * 26 - 30 * kipp };
  };
  return (
    <SVG groesse={groesse}>
      <line x1="24" y1="172" x2="180" y2="172" stroke={FARBEN.neben} strokeWidth={5} opacity={0.5} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
      <rect x="112" y="162" width="18" height="10" rx="4" stroke={FARBEN.akzent} strokeWidth={5} opacity={p} />
      {t < stolper ? <circle cx="121" cy="152" r={4 + Math.sin(t * 5)} fill={FARBEN.highlight} opacity={p} /> : null}
      <g transform={`rotate(${dreh} 90 170) translate(82 170) scale(1.3) translate(-82 -170)`} opacity={p}>
        <circle cx="82" cy="70" r="12" stroke={FARBEN.neben} strokeWidth={6} />
        <line x1="82" y1="82" x2="82" y2="126" stroke={FARBEN.neben} strokeWidth={6} />
        <line x1="82" y1="96" {...arm(schritt)} stroke={FARBEN.neben} strokeWidth={6} />
        <line x1="82" y1="96" {...arm(-schritt)} stroke={FARBEN.neben} strokeWidth={6} />
        <line x1="82" y1="126" {...bein(schritt)} stroke={FARBEN.neben} strokeWidth={6} />
        <line x1="82" y1="126" {...bein(-schritt)} stroke={FARBEN.neben} strokeWidth={6} />
      </g>
      <g opacity={staub} stroke={FARBEN.neben} strokeWidth={4}>
        <line x1="104" y1="166" x2="96" y2="156" />
        <line x1="138" y1="166" x2="148" y2="156" />
      </g>
      {wolke > 0.01 ? (
        <g transform={`translate(146 46) scale(${1.35 * wolke * (1 + 0.04 * Math.sin(t * 3))}) translate(-146 -46)`}>
          <circle cx="112" cy="80" r="4" fill={FARBEN.neben} />
          <circle cx="122" cy="68" r="6" fill={FARBEN.neben} />
          <path d="M126 52 C122 38 138 30 146 38 C152 26 172 30 170 44 C182 46 182 64 168 64 L132 64 C120 64 118 52 126 52 Z" stroke={FARBEN.neben} strokeWidth={5} />
          <rect x="140" y="46" width="14" height="8" rx="3" stroke={FARBEN.akzent} strokeWidth={4} />
        </g>
      ) : null}
      <g opacity={puff} stroke={FARBEN.akzent} strokeWidth={4}>
        <line x1="146" y1="30" x2="146" y2="18" />
        <line x1="170" y1="38" x2="180" y2="30" />
        <line x1="122" y1="38" x2="112" y2="30" />
        <line x1="176" y1="60" x2="188" y2="62" />
      </g>
    </SVG>
  );
};

// Sonne (Strahlen) oder Mond (Sichel) – Hilfsgrafik für Uhr und Bett. `mond` 0–1 blendet über.
const SonneMond: React.FC<{ x: number; y: number; mond: number; t: number }> = ({ x, y, mond, t }) => (
  <g>
    <g opacity={1 - mond} transform={`rotate(${t * 20} ${x} ${y})`}>
      <circle cx={x} cy={y} r="10" stroke={FARBEN.highlight} strokeWidth={5} />
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * 2 * Math.PI;
        return <line key={i} x1={x + 15 * Math.cos(a)} y1={y + 15 * Math.sin(a)} x2={x + 21 * Math.cos(a)} y2={y + 21 * Math.sin(a)} stroke={FARBEN.highlight} strokeWidth={4} />;
      })}
    </g>
    <g opacity={mond}>
      <path d={`M${x + 4} ${y - 14} A14 14 0 1 0 ${x + 12} ${y + 8} A11 11 0 1 1 ${x + 4} ${y - 14} Z`} stroke={FARBEN.neben} strokeWidth={5} />
      <circle cx={x + 16} cy={y - 12} r={3 + Math.sin(t * 4)} fill={FARBEN.highlight} />
    </g>
  </g>
);

// Innere Uhr: Zeiger laufen ständig. Ereignis 1 (z. B. „später“): Zeiger drehen schnell zwei Stunden vor,
// die Sonne wird zum Mond.
const Uhr: React.FC<GrafikProps> = ({ groesse, szene, versatz = 0 }) => {
  const { t } = useZeit();
  const p = useZeichnen(1);
  const vor = ab(t, ereignis(szene, versatz, 0, 'später'), 0.9);
  const ruck = ausschlag(t, ereignis(szene, versatz, 0, 'später'), 0.6);
  const cx = 96;
  const cy = 112;
  const minute = (t * 60 + vor * 720) % 360;
  const stunde = 300 + t * 5 + vor * 60;
  const zeiger = (w: number, l: number) => {
    const a = ((w - 90) * Math.PI) / 180;
    return { x2: cx + l * Math.cos(a), y2: cy + l * Math.sin(a) };
  };
  return (
    <SVG groesse={groesse}>
      <g transform={`translate(${cx} ${cy}) scale(${1 + 0.06 * ruck}) translate(${-cx} ${-cy})`}>
        <circle cx={cx} cy={cy} r="62" stroke={FARBEN.neben} strokeWidth={7} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i / 12) * 2 * Math.PI;
          const lang = i % 3 === 0 ? 10 : 5;
          return <line key={i} x1={cx + (50 - lang) * Math.sin(a)} y1={cy - (50 - lang) * Math.cos(a)} x2={cx + 52 * Math.sin(a)} y2={cy - 52 * Math.cos(a)} stroke={FARBEN.neben} strokeWidth={4} opacity={0.6 * p} />;
        })}
        <g opacity={p}>
          <line x1={cx} y1={cy} {...zeiger(stunde, 28)} stroke={FARBEN.neben} strokeWidth={7} />
          <line x1={cx} y1={cy} {...zeiger(minute, 42)} stroke={FARBEN.akzent} strokeWidth={6} />
          <circle cx={cx} cy={cy} r="6" fill={FARBEN.akzent} />
        </g>
      </g>
      <g opacity={ab(t, 0.8, 0.3)}>
        <SonneMond x={160} y={40} mond={vor} t={t} />
      </g>
    </SVG>
  );
};

// Akku: lädt sich auf (gelber Blitz). Ereignis 1 (z. B. „zu wenig“): fällt schnell auf einen Rest und blinkt.
const Akku: React.FC<GrafikProps> = ({ groesse, szene, versatz = 0 }) => {
  const { t } = useZeit();
  const p = useZeichnen(0.9);
  const leer = ereignis(szene, versatz, 0, 'zu wenig');
  const laden = Math.min(0.92, Math.max(0, (t - 0.8) * 0.45));
  const fall = ab(t, leer, 0.6);
  const stand = laden * (1 - fall) + 0.14 * fall;
  const blinken = fall >= 1 ? 0.45 + 0.55 * Math.abs(Math.sin(t * 5)) : 1;
  const wackeln = zucken(t, leer, 4);
  const breite = 108 * stand;
  return (
    <SVG groesse={groesse}>
      <g transform={`rotate(${wackeln} 100 100)`}>
        <rect x="36" y="66" width="120" height="68" rx="12" stroke={FARBEN.neben} strokeWidth={7} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
        <rect x="160" y="88" width="10" height="24" rx="4" stroke={FARBEN.neben} strokeWidth={6} opacity={p} />
        {breite > 1 ? <rect x="42" y="72" width={breite} height="56" rx="7" fill={FARBEN.akzent} opacity={blinken} /> : null}
        {/* Strichmarken auf dem Akku */}
        {[1, 2, 3].map((i) => (
          <line key={i} x1={42 + i * 27} y1="76" x2={42 + i * 27} y2="124" stroke={FARBEN.hintergrund} strokeWidth={4} opacity={0.5} />
        ))}
      </g>
      {fall < 0.5 && t > 0.8 ? (
        <g opacity={1 - fall * 2}>
          <path d="M106 26 L90 52 H104 L94 78 L118 46 H104 L114 26 Z" fill={FARBEN.highlight} opacity={0.85 + 0.15 * Math.sin(t * 6)} />
        </g>
      ) : null}
      {fall > 0 ? (
        <g opacity={fall} stroke={FARBEN.neben} strokeWidth={5}>
          <line x1="96" y1="150" x2="96" y2={168 + 2 * Math.sin(t * 5)} />
          <circle cx="96" cy="182" r="3" fill={FARBEN.neben} />
        </g>
      ) : null}
    </SVG>
  );
};

// Bett: Figur liegt im Bett, nachts mit Mond und Handy-Leuchten. Ereignis 1 (z. B. „hellwach“): Augen weit auf.
// Ereignis 2 (z. B. „sieben“): Wecker klingelt, Mond wird Sonne, Augen zu, „Z“ steigen auf.
const Bett: React.FC<GrafikProps> = ({ groesse, szene, versatz = 0 }) => {
  const { t } = useZeit();
  const p = useZeichnen(1);
  const wach = ereignis(szene, versatz, 0, 'hellwach');
  const morgen = ereignis(szene, versatz, 1, 'sieben');
  const weit = ausschlag(t, wach, 0.9);
  const tag = ab(t, morgen, 0.4);
  const klingeln = morgen !== null && t >= morgen ? Math.sin(t * 40) * 8 * Math.max(0.3, Math.exp(-(t - morgen) * 0.8)) : 0;
  const augenAuf = tag < 0.5;
  return (
    <SVG groesse={groesse}>
      <g transform="translate(100 112) scale(1.25) translate(-100 -112)">
      {/* Bett */}
      <g stroke={FARBEN.neben} strokeWidth={6} opacity={p}>
        <line x1="26" y1="104" x2="26" y2="178" />
        <line x1="26" y1="160" x2="176" y2="160" />
        <line x1="176" y1="148" x2="176" y2="178" />
      </g>
      <rect x="26" y="140" width="150" height="20" rx="6" stroke={FARBEN.neben} strokeWidth={5} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
      <ellipse cx="52" cy="134" rx="18" ry="7" stroke={FARBEN.neben} strokeWidth={5} opacity={p} />
      {/* Figur */}
      <g opacity={p} transform={`translate(0 ${Math.sin(t * 1.6) * 1})`}>
        <circle cx="58" cy="118" r="15" stroke={FARBEN.neben} strokeWidth={6} />
        {augenAuf ? (
          <>
            <circle cx="53" cy="116" r={2.5 + 2.5 * weit} fill={FARBEN.text} />
            <circle cx="63" cy="116" r={2.5 + 2.5 * weit} fill={FARBEN.text} />
          </>
        ) : (
          <>
            <line x1="49" y1="117" x2="56" y2="117" stroke={FARBEN.text} strokeWidth={3} />
            <line x1="60" y1="117" x2="67" y2="117" stroke={FARBEN.text} strokeWidth={3} />
          </>
        )}
        <path d="M76 140 C76 120 104 112 172 120 L172 140" stroke={FARBEN.akzent} strokeWidth={6} />
      </g>
      {/* Handy-Leuchten nachts */}
      {tag < 1 ? (
        <g opacity={(1 - tag) * ab(t, 0.9, 0.3)}>
          <circle cx="88" cy="104" r={14 + 2 * Math.sin(t * 7)} fill={FARBEN.highlight} opacity={0.2} />
          <rect x="82" y="94" width="12" height="20" rx="3" stroke={FARBEN.highlight} strokeWidth={4} />
        </g>
      ) : null}
      <g opacity={ab(t, 0.8, 0.3)}>
        <SonneMond x={150} y={38} mond={1 - tag} t={t} />
      </g>
      {/* Wecker */}
      <g opacity={tag} transform={`rotate(${klingeln} 110 50)`}>
        <circle cx="110" cy="54" r="14" stroke={FARBEN.neben} strokeWidth={5} />
        <line x1="110" y1="54" x2="110" y2="46" stroke={FARBEN.akzent} strokeWidth={4} />
        <line x1="110" y1="54" x2="116" y2="56" stroke={FARBEN.akzent} strokeWidth={4} />
        <path d="M96 40 A8 8 0 0 1 104 36" stroke={FARBEN.neben} strokeWidth={5} />
        <path d="M116 36 A8 8 0 0 1 124 40" stroke={FARBEN.neben} strokeWidth={5} />
      </g>
      {tag > 0 ? (
        <g opacity={0.8 * tag} stroke={FARBEN.akzent} strokeWidth={4}>
          <line x1="88" y1="44" x2="80" y2="40" />
          <line x1="132" y1="44" x2="140" y2="40" />
          <line x1="88" y1="62" x2="80" y2="66" />
          <line x1="132" y1="62" x2="140" y2="66" />
        </g>
      ) : null}
      {/* Z Z steigen auf */}
      {tag > 0
        ? [0, 1, 2].map((i) => {
            const phase = ((t - (morgen ?? 0)) * 0.6 + i / 3) % 1;
            return (
              <text key={i} x={72 - phase * 18} y={100 - phase * 44} fontFamily="Nunito, sans-serif" fontWeight={800} fontSize={14 + 8 * phase} fill={FARBEN.neben} opacity={tag * Math.sin(Math.PI * phase)}>
                Z
              </text>
            );
          })
        : null}
      </g>
    </SVG>
  );
};

// Sonnenaufgang: Horizont mit Morgenschimmer. Ereignis 1 (z. B. „Tageslicht“): die Sonne geht auf, Strahlen drehen sich.
// Ereignis 2 (z. B. „abends“): die Sonne geht unter, der Mond erscheint, ein Handy daneben wird dunkel.
const Sonne: React.FC<GrafikProps> = ({ groesse, szene, versatz = 0 }) => {
  const { t } = useZeit();
  const p = useZeichnen(0.9);
  const clipId = `himmel-${React.useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const auf = ab(t, ereignis(szene, versatz, 0, 'Tageslicht'), 0.9);
  const abendZeit = ereignis(szene, versatz, 1, 'abends');
  const unter = ab(t, abendZeit, 0.8);
  const hoehe = auf * (1 - unter);
  const sy = 160 - 78 * hoehe;
  const handy = ab(t, abendZeit, 0.3);
  const handyAus = ab(t, abendZeit === null ? null : abendZeit + 0.6, 0.5);
  return (
    <SVG groesse={groesse}>
      <g transform="translate(100 110) scale(1.3) translate(-100 -110)">
      <defs>
        <clipPath id={clipId}>
          <rect x="0" y="-40" width="200" height="182" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <circle cx="100" cy={sy} r={38 + 4 * Math.sin(t * 3)} fill={FARBEN.highlight} opacity={0.12 + 0.18 * hoehe} />
        <g transform={`rotate(${t * 25} 100 ${sy})`} opacity={hoehe}>
          {Array.from({ length: 10 }, (_, i) => {
            const a = (i / 10) * 2 * Math.PI;
            return <line key={i} x1={100 + 30 * Math.cos(a)} y1={sy + 30 * Math.sin(a)} x2={100 + 42 * Math.cos(a)} y2={sy + 42 * Math.sin(a)} stroke={FARBEN.highlight} strokeWidth={6} />;
          })}
        </g>
        <circle cx="100" cy={sy} r="22" stroke={FARBEN.highlight} strokeWidth={7} />
      </g>
      <line x1="20" y1="142" x2="180" y2="142" stroke={FARBEN.neben} strokeWidth={6} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
      <g opacity={0.5 * p} stroke={FARBEN.neben} strokeWidth={5}>
        <line x1="44" y1="160" x2="84" y2="160" />
        <line x1="116" y1="160" x2="156" y2="160" />
        <line x1="72" y1="176" x2="128" y2="176" />
      </g>
      <g opacity={unter}>
        <path d="M44 30 A16 16 0 1 0 58 54 A12 12 0 1 1 44 30 Z" stroke={FARBEN.neben} strokeWidth={5} />
      </g>
      <g opacity={handy} transform="translate(150 70)">
        <rect x="-12" y="-22" width="24" height="44" rx="6" stroke={FARBEN.neben} strokeWidth={5} />
        <rect x="-6" y="-14" width="12" height="26" rx="2" fill={FARBEN.akzent} opacity={1 - handyAus} />
      </g>
      </g>
    </SVG>
  );
};

// Fernseher: Film flimmert, Fortschrittsbalken läuft weiter, Antenne mit gelbem Lichtpunkt.
// Ereignis 1 (Standard: Betonungswort): ein gelangweiltes Gesicht erscheint – der Film ist schlecht.
const Fernseher: React.FC<GrafikProps> = ({ groesse, szene, versatz = 0 }) => {
  const { t } = useZeit();
  const p = useZeichnen(0.9);
  const an = ab(t, 0.8, 0.3);
  const gesicht = ab(t, ereignis(szene, versatz, 0), 0.4);
  const fortschritt = Math.min(0.96, 0.15 + t * 0.06);
  return (
    <SVG groesse={groesse}>
      <line x1="84" y1="44" x2="66" y2="14" stroke={FARBEN.neben} strokeWidth={5} opacity={p} />
      <line x1="116" y1="44" x2="134" y2="14" stroke={FARBEN.neben} strokeWidth={5} opacity={p} />
      <circle cx="134" cy="14" r={10 + 2 * Math.sin(t * 4)} fill={FARBEN.highlight} opacity={0.25 * p} />
      <circle cx="134" cy="14" r="5" fill={FARBEN.highlight} opacity={p} />
      <rect x="28" y="44" width="144" height="104" rx="14" stroke={FARBEN.neben} strokeWidth={7} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
      <line x1="76" y1="148" x2="64" y2="172" stroke={FARBEN.neben} strokeWidth={6} opacity={p} />
      <line x1="124" y1="148" x2="136" y2="172" stroke={FARBEN.neben} strokeWidth={6} opacity={p} />
      <g opacity={an}>
        {/* Flimmern */}
        {[0, 1, 2, 3].map((i) => {
          const y = 62 + ((t * 40 + i * 18) % 64);
          return <line key={i} x1="44" y1={y} x2={156} y2={y} stroke={FARBEN.akzent} strokeWidth={3} opacity={0.18} />;
        })}
        <g opacity={1 - gesicht}>
          <path d="M92 76 L118 94 L92 112 Z" fill={FARBEN.akzent} opacity={0.8 + 0.2 * Math.sin(t * 4)} />
        </g>
        <g opacity={gesicht} transform={`translate(100 92) scale(${0.7 + 0.3 * gesicht}) translate(-100 -92)`}>
          <line x1="78" y1="84" x2="90" y2="84" stroke={FARBEN.text} strokeWidth={5} />
          <line x1="110" y1="84" x2="122" y2="84" stroke={FARBEN.text} strokeWidth={5} />
          <path d="M84 110 Q100 100 116 110" stroke={FARBEN.text} strokeWidth={5} />
        </g>
        <line x1="44" y1="134" x2="156" y2="134" stroke={FARBEN.neben} strokeWidth={5} opacity={0.35} />
        <line x1="44" y1="134" x2={44 + 112 * fortschritt} y2="134" stroke={FARBEN.akzent} strokeWidth={5} />
        <circle cx={44 + 112 * fortschritt} cy="134" r="5" fill={FARBEN.akzent} />
      </g>
    </SVG>
  );
};

// Versunkene Kosten: Münzen fallen nacheinander ins Wasser und versinken (Wellenringe).
// Ereignis 1 (z. B. „investiert“): ein ganzer Schwall Münzen auf einmal.
const Muenzen: React.FC<GrafikProps> = ({ groesse, szene, versatz = 0 }) => {
  const { t } = useZeit();
  const p = useZeichnen(0.9);
  const schwall = ereignis(szene, versatz, 0, 'investiert');
  const WASSER = 112;
  const muenzen: { start: number; x: number }[] = [];
  for (let i = 0; i < 40; i++) muenzen.push({ start: 0.9 + i * 0.7, x: 100 + ((i * 37) % 50) - 25 });
  if (schwall !== null) for (let i = 0; i < 5; i++) muenzen.push({ start: schwall + i * 0.09, x: 70 + i * 15 });
  const welle = (x: number) => 3 * Math.sin(x / 12 + t * 3);
  const wasserPfad = Array.from({ length: 41 }, (_, i) => {
    const x = 20 + i * 4;
    return `${i === 0 ? 'M' : 'L'}${x} ${(WASSER + welle(x)).toFixed(1)}`;
  }).join(' ');
  return (
    <SVG groesse={groesse}>
      <path d={wasserPfad} stroke={FARBEN.neben} strokeWidth={6} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
      {muenzen.map((m, i) => {
        const z = t - m.start;
        if (z < 0 || z > 2.2) return null;
        const fallZeit = 0.55;
        const y = z < fallZeit ? 10 + (WASSER - 10) * (z / fallZeit) ** 2 : WASSER + (z - fallZeit) * 32;
        const unter = z >= fallZeit;
        const deck = unter ? Math.max(0, 1 - (z - fallZeit) / 1.4) : 1;
        const dreh = Math.cos(z * 9 + i);
        return (
          <g key={i}>
            <ellipse cx={m.x} cy={y} rx={13 * Math.max(0.25, Math.abs(dreh))} ry="13" stroke={unter ? FARBEN.akzent : FARBEN.highlight} strokeWidth={5} opacity={deck * (unter ? 0.6 : 1)} />
            {unter && z - fallZeit < 0.7 ? (
              <ellipse cx={m.x} cy={WASSER} rx={8 + (z - fallZeit) * 50} ry={2 + (z - fallZeit) * 6} stroke={FARBEN.neben} strokeWidth={3} opacity={(1 - (z - fallZeit) / 0.7) * 0.7} />
            ) : null}
          </g>
        );
      })}
      {/* Grund mit versunkenen Münzen */}
      <g opacity={0.45 * p} stroke={FARBEN.akzent} strokeWidth={4}>
        <ellipse cx="74" cy="176" rx="12" ry="5" />
        <ellipse cx="100" cy="180" rx="12" ry="5" />
        <ellipse cx="126" cy="175" rx="12" ry="5" />
        <ellipse cx="88" cy="168" rx="12" ry="5" />
      </g>
    </SVG>
  );
};

// Waage: Ereignis 1 (z. B. „Verluste“): links fällt ein Gewicht hinein, die Waage kippt deutlich.
// Ereignis 2 (z. B. „Gewinne“): rechts gleich großes Gewicht – die Waage hebt sich nur halb, Verluste wiegen schwerer.
const Waage: React.FC<GrafikProps> = ({ groesse, szene, versatz = 0 }) => {
  const { t } = useZeit();
  const p = useZeichnen(1);
  const e1 = ereignis(szene, versatz, 0, 'Verluste');
  const e2 = ereignis(szene, versatz, 1, 'Gewinne');
  const links = ab(t, e1, 0.5);
  const rechts = ab(t, e2, 0.5);
  const winkel = -16 * links + 7 * rechts + Math.sin(t * 2) * 1.2 + zucken(t, e1, 3) + zucken(t, e2, 2);
  const a = (winkel * Math.PI) / 180;
  const arm = 62;
  const lx = 100 - arm * Math.cos(a);
  const ly = 58 - arm * Math.sin(a);
  const rx = 100 + arm * Math.cos(a);
  const ry = 58 + arm * Math.sin(a);
  const schale = (x: number, y: number, zeichen: string, gewicht: number, fall: number) => (
    <g>
      <line x1={x} y1={y} x2={x - 22} y2={y + 44} stroke={FARBEN.neben} strokeWidth={3} />
      <line x1={x} y1={y} x2={x + 22} y2={y + 44} stroke={FARBEN.neben} strokeWidth={3} />
      <path d={`M${x - 30} ${y + 44} Q${x} ${y + 66} ${x + 30} ${y + 44} Z`} stroke={FARBEN.neben} strokeWidth={5} />
      <text x={x} y={y + 90} textAnchor="middle" fontFamily="Nunito, sans-serif" fontWeight={800} fontSize={24} fill={FARBEN.akzent}>
        {zeichen}
      </text>
      {gewicht > 0 ? (
        <rect x={x - 12} y={y + 18 - (1 - fall) * 60} width="24" height="22" rx="5" fill={FARBEN.akzent} opacity={gewicht} />
      ) : null}
    </g>
  );
  return (
    <SVG groesse={groesse}>
      <line x1="100" y1="58" x2="100" y2="176" stroke={FARBEN.neben} strokeWidth={7} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
      <line x1="70" y1="176" x2="130" y2="176" stroke={FARBEN.neben} strokeWidth={7} opacity={p} />
      <g opacity={p}>
        <line x1={lx} y1={ly} x2={rx} y2={ry} stroke={FARBEN.neben} strokeWidth={6} />
        {schale(lx, ly, '−', links > 0 ? 1 : 0, links)}
        {schale(rx, ry, '+', rechts > 0 ? 1 : 0, rechts)}
        <circle cx="100" cy="58" r={11 + Math.sin(t * 4)} fill={FARBEN.highlight} opacity={0.25} />
        <circle cx="100" cy="58" r="6" fill={FARBEN.highlight} />
      </g>
    </SVG>
  );
};

// Teller: normale Portion mit Dampf. Ereignis 1 (z. B. „Teller“): weitere Portionen stapeln sich schnell.
// Ereignis 2 (z. B. „Bauchweh“): der Teller wackelt, Wellenlinien zeigen: zu viel.
const PORTIONEN: [number, number, number][] = [
  // x, y, Radius – die ersten zwei liegen von Anfang an da
  [86, 128, 14], [112, 128, 13], [99, 112, 13], [76, 112, 11], [122, 112, 11], [98, 96, 12], [99, 80, 10],
];

const Teller: React.FC<GrafikProps> = ({ groesse, szene, versatz = 0 }) => {
  const { t } = useZeit();
  const p = useZeichnen(0.9);
  const nachschlag = ereignis(szene, versatz, 0, 'Teller');
  const weh = ereignis(szene, versatz, 1, 'Bauchweh');
  const wackeln = weh !== null && t >= weh ? Math.sin(t * 22) * 5 * Math.exp(-(t - weh) * 1.2) + Math.sin(t * 3) * 1.5 : 0;
  const ubel = ab(t, weh, 0.4);
  const hoechste = PORTIONEN.reduce((m, [, y], i) => {
    const da = i < 2 ? ab(t, 0.7 + i * 0.2, 0.3) : ab(t, nachschlag === null ? null : nachschlag + (i - 2) * 0.12, 0.25);
    return da > 0.5 ? Math.min(m, y) : m;
  }, 140);
  return (
    <SVG groesse={groesse}>
      <g transform="translate(100 110) scale(1.3) translate(-100 -110)">
      <g transform={`rotate(${wackeln} 100 140)`}>
        <line x1="22" y1="100" x2="22" y2="150" stroke={FARBEN.neben} strokeWidth={5} opacity={p} />
        <line x1="16" y1="100" x2="16" y2="116" stroke={FARBEN.neben} strokeWidth={4} opacity={p} />
        <line x1="28" y1="100" x2="28" y2="116" stroke={FARBEN.neben} strokeWidth={4} opacity={p} />
        <path d="M178 100 C188 112 186 124 178 128 L178 150" stroke={FARBEN.neben} strokeWidth={5} opacity={p} />
        <ellipse cx="100" cy="142" rx="66" ry="17" stroke={FARBEN.neben} strokeWidth={7} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
        <ellipse cx="100" cy="142" rx="44" ry="10" stroke={FARBEN.neben} strokeWidth={4} opacity={0.5 * p} />
        {PORTIONEN.map(([x, y, r], i) => {
          const da = i < 2 ? ab(t, 0.7 + i * 0.2, 0.3) : ab(t, nachschlag === null ? null : nachschlag + (i - 2) * 0.12, 0.25);
          if (da <= 0) return null;
          return <circle key={i} cx={x} cy={y - (1 - da) * 40} r={r} stroke={i % 2 ? FARBEN.akzent : FARBEN.neben} strokeWidth={5} opacity={da} />;
        })}
        <circle cx="99" cy={hoechste - 18} r={4 + Math.sin(t * 5)} fill={FARBEN.highlight} opacity={ab(t, 1.0, 0.3)} />
      </g>
      {/* Dampf */}
      <g opacity={(1 - ubel) * ab(t, 1.0, 0.4) * 0.7} stroke={FARBEN.neben} strokeWidth={4}>
        {[0, 1, 2].map((i) => {
          const ph = (t * 0.7 + i / 3) % 1;
          const x = 80 + i * 20;
          const y = hoechste - 26 - ph * 30;
          return <path key={i} d={`M${x} ${y + 14} C${x - 6} ${y + 8} ${x + 6} ${y + 4} ${x} ${y - 2}`} opacity={Math.sin(Math.PI * ph)} />;
        })}
      </g>
      {/* Übelkeit */}
      <g opacity={ubel} stroke={FARBEN.akzent} strokeWidth={4}>
        {[0, 1, 2].map((i) => {
          const y = 24 + i * 14 + Math.sin(t * 4 + i) * 2;
          return <path key={i} d={`M128 ${y} q8 -6 16 0 q8 6 16 0 q8 -6 16 0`} />;
        })}
      </g>
      </g>
    </SVG>
  );
};

// Wegweiser: ein Pfeil zeigt zurück, einer nach vorne. Ereignis 1 (z. B. „zurück“): der Pfeil nach hinten wird
// durchgestrichen und blass. Ereignis 2 (z. B. „aufhören“): der Pfeil nach vorne leuchtet auf (gelber Lichtpunkt).
const Wegweiser: React.FC<GrafikProps> = ({ groesse, szene, versatz = 0 }) => {
  const { t } = useZeit();
  const p = useZeichnen(1);
  const zurueck = ab(t, ereignis(szene, versatz, 0, 'zurück'), 0.4);
  const vorTime = ereignis(szene, versatz, 1, 'aufhören');
  const vor = ab(t, vorTime, 0.4);
  const puls = ausschlag(t, vorTime, 0.8);
  const schwingen = Math.sin(t * 1.8) * 2;
  return (
    <SVG groesse={groesse}>
      <g transform="translate(100 110) scale(1.25) translate(-100 -110)">
      <line x1="100" y1="44" x2="100" y2="176" stroke={FARBEN.neben} strokeWidth={7} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
      <line x1="70" y1="176" x2="130" y2="176" stroke={FARBEN.neben} strokeWidth={6} opacity={p} />
      {/* zurück */}
      <g opacity={p * (1 - 0.55 * zurueck)} transform={`rotate(${-schwingen * 0.5} 100 72)`}>
        <path d="M148 56 H66 L48 72 L66 88 H148 Z" stroke={FARBEN.neben} strokeWidth={6} />
        <line x1="78" y1="72" x2="128" y2="72" stroke={FARBEN.neben} strokeWidth={4} opacity={0.6} />
      </g>
      {zurueck > 0 ? (
        <g stroke={FARBEN.akzent} strokeWidth={6}>
          <line x1="62" y1="52" x2={62 + 88 * zurueck} y2={52 + 40 * zurueck} />
          <line x1="150" y1="52" x2={150 - 88 * zurueck} y2={52 + 40 * zurueck} />
        </g>
      ) : null}
      {/* nach vorne */}
      <g opacity={p} transform={`rotate(${schwingen} 100 120) translate(100 120) scale(${1 + 0.08 * puls}) translate(-100 -120)`}>
        <path d="M52 104 H134 L152 120 L134 136 H52 Z" fill={FARBEN.akzent} fillOpacity={0.15 + 0.6 * vor} stroke={vor > 0.5 ? FARBEN.akzent : FARBEN.neben} strokeWidth={6} />
        <line x1="64" y1="120" x2="122" y2="120" stroke={vor > 0.5 ? FARBEN.text : FARBEN.neben} strokeWidth={4} opacity={0.7} />
        {vor > 0 ? (
          <>
            <circle cx="152" cy="120" r={14 + 3 * Math.sin(t * 5)} fill={FARBEN.highlight} opacity={0.25 * vor} />
            <circle cx="152" cy="120" r="6" fill={FARBEN.highlight} opacity={vor} />
          </>
        ) : null}
      </g>
      </g>
    </SVG>
  );
};


// Zwei Köpfe im Profil, die sich anschauen. Über jedem eine Gedankenblase mit einem ANDEREN Symbol
// (links Kreis, rechts Raute): Jeder denkt etwas anderes. Ereignis 1 (z. B. „deinem“): linke Blase poppt,
// Ereignis 2 (z. B. „meinem“): rechte Blase poppt, Ereignis 3 (z. B. „Mind“): ein gelber Lichtpunkt
// wandert von Kopf zu Kopf, eine gestrichelte Verbindung bleibt und fließt weiter.
const KOPF_LINKS = 'M44 176 V150 C30 146 26 128 30 112 C34 90 50 76 70 76 C90 76 102 90 102 106 L112 120 L102 124 C104 136 98 146 86 148 V176';
const Koepfe: React.FC<GrafikProps> = ({ groesse, szene, versatz = 0 }) => {
  const { t } = useZeit();
  const p = useZeichnen(1.1);
  const tL = ereignis(szene, versatz, 0, 'deinem') ?? 1.3;
  const tR = ereignis(szene, versatz, 1, 'meinem') ?? 1.9;
  const tV = ereignis(szene, versatz, 2, 'Mind', 'weiß');
  const blaseL = ab(t, tL, 0.35);
  const blaseR = ab(t, tR, 0.35);
  const popL = ausschlag(t, tL, 0.6);
  const popR = ausschlag(t, tR, 0.6);
  const verb = ab(t, tV, 0.5);
  const reise = tV === null || t < tV ? 0 : ((t - tV) / 1.4) % 1;
  const blase = (cx: number, cy: number, auf: number, pop: number, phase: number, symbol: React.ReactNode) => {
    const y = cy + Math.sin(t * 2 + phase) * 4;
    const s = auf * (1 + 0.15 * pop);
    return (
      <g transform={`translate(${cx} ${y}) scale(${s}) translate(${-cx} ${-y})`} opacity={auf}>
        <circle cx={cx - 18} cy={y + 34} r={5} stroke={FARBEN.neben} strokeWidth={4} />
        <circle cx={cx - 8} cy={y + 24} r={7} stroke={FARBEN.neben} strokeWidth={4} />
        <ellipse cx={cx} cy={y} rx={30} ry={20} stroke={FARBEN.neben} strokeWidth={5} />
        {symbol}
      </g>
    );
  };
  const yL = 34 + Math.sin(t * 2) * 4;
  const yR = 34 + Math.sin(t * 2 + 1.7) * 4;
  return (
    <SVG groesse={groesse}>
      {/* Köpfe */}
      <g transform="translate(-16 0)">
        <path d={KOPF_LINKS} stroke={FARBEN.neben} strokeWidth={6} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
      </g>
      <g transform="translate(216 0) scale(-1 1)">
        <path d={KOPF_LINKS} stroke={FARBEN.neben} strokeWidth={6} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
      </g>
      <circle cx={66} cy={100 + Math.sin(t * 3) * 0.8} r={4} fill={FARBEN.neben} opacity={p} />
      <circle cx={134} cy={100 + Math.sin(t * 3 + 1) * 0.8} r={4} fill={FARBEN.neben} opacity={p} />
      {/* Gedanken: links Kreis, rechts Raute */}
      {blase(40, 34, blaseL, popL, 0, <circle cx={40} cy={yL} r={8 + 1.5 * Math.sin(t * 4)} fill={FARBEN.akzent} />)}
      {blase(160, 34, blaseR, popR, 1.7, (
        <path d={`M160 ${yR - 10} L170 ${yR} L160 ${yR + 10} L150 ${yR} Z`} fill={FARBEN.akzent} transform={`rotate(${Math.sin(t * 3) * 10} 160 ${yR})`} />
      ))}
      {/* Verbindung: Ich verstehe, dass du anders denkst */}
      {verb > 0 ? (
        <>
          <path d="M72 84 Q100 58 128 84" stroke={FARBEN.akzent} strokeWidth={4} strokeDasharray="6 9" strokeDashoffset={-t * 25} opacity={verb} />
          {(() => {
            const u = reise;
            const x = 72 + 56 * u;
            const y = (1 - u) * (1 - u) * 84 + 2 * (1 - u) * u * 58 + u * u * 84;
            return (
              <>
                <circle cx={x} cy={y} r={11} fill={FARBEN.highlight} opacity={0.25 * verb} />
                <circle cx={x} cy={y} r={5} fill={FARBEN.highlight} opacity={verb} />
              </>
            );
          })()}
        </>
      ) : null}
    </SVG>
  );
};

// Heimlich gucken: Kind dreht dem Spielzeug (Geschenk-Kiste mit Stern) den Rücken zu.
// Die Augen wandern immer wieder unruhig. Ereignis 1 (z. B. „heimlich“): Kopf und Augen schnellen
// zum Spielzeug, der Stern blitzt gelb auf, danach schielt das Kind immer wieder rüber.
const Gucken: React.FC<GrafikProps> = ({ groesse, szene, versatz = 0 }) => {
  const { t } = useZeit();
  const p = useZeichnen(1);
  const tG = ereignis(szene, versatz, 0, 'heimlich') ?? 1.6;
  const guck = ab(t, tG, 0.18);
  const blitz = ausschlag(t, tG, 0.8);
  // vor dem Gucken: Augen nach links, leicht unruhig; danach: immer wieder kurz zurück
  const unruhe = Math.sin(t * 2.6) * 2.5;
  const nachher = guck > 0 ? 0.75 + 0.25 * Math.max(0, Math.sin((t - tG) * 2.2)) : 0;
  const blick = (1 - guck) * (-7 + unruhe) + guck * (-7 + 14 * nachher);
  const kopfDreh = -6 + 14 * guck * nachher;
  const blinzeln = (t % 3.1) > 3.0 ? 0.2 : 1;
  const stern = (cx: number, cy: number, r: number) => {
    const pts = Array.from({ length: 10 }, (_, i) => {
      const a = (Math.PI / 5) * i - Math.PI / 2;
      const rr = i % 2 === 0 ? r : r * 0.45;
      return `${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`;
    });
    return pts.join(' ');
  };
  const sternDreh = t * 20;
  return (
    <SVG groesse={groesse}>
      <line x1="16" y1="178" x2="184" y2="178" stroke={FARBEN.neben} strokeWidth={5} opacity={0.5 * p} />
      {/* Spielzeug-Kiste rechts */}
      <g opacity={p}>
        <rect x="128" y="126" width="48" height="52" rx="4" stroke={FARBEN.neben} strokeWidth={6} />
        <line x1="152" y1="126" x2="152" y2="178" stroke={FARBEN.akzent} strokeWidth={5} />
        <circle cx="152" cy="102" r={18 + 8 * blitz} fill={FARBEN.highlight} opacity={0.15 + 0.35 * blitz} />
        <polygon points={stern(152, 102, 16 + 5 * blitz)} fill={guck > 0 ? FARBEN.highlight : FARBEN.akzent} transform={`rotate(${sternDreh} 152 102)`} />
      </g>
      {/* Kind links, Körper dem Betrachter zugewandt, Kopf dreht sich */}
      <path d="M44 178 C44 144 56 130 76 130 C96 130 108 144 108 178" stroke={FARBEN.neben} strokeWidth={6} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
      <g transform={`rotate(${kopfDreh} 76 118)`} opacity={p}>
        <circle cx="76" cy="92" r="28" stroke={FARBEN.neben} strokeWidth={6} />
        <ellipse cx={66 + blick} cy="90" rx="4.5" ry={4.5 * blinzeln} fill={FARBEN.text} />
        <ellipse cx={86 + blick} cy="90" rx="4.5" ry={4.5 * blinzeln} fill={FARBEN.text} />
        <path d={`M${68 + blick * 0.4} 106 Q${76 + blick * 0.4} ${110 - 4 * guck} ${84 + blick * 0.4} 106`} stroke={FARBEN.neben} strokeWidth={4} />
      </g>
      {/* „erwischt“-Striche beim Gucken */}
      {blitz > 0
        ? [-35, 0, 35].map((w) => {
            const a = (w * Math.PI) / 180;
            return (
              <line key={w} x1={112 + Math.sin(a) * 6} y1={66 - Math.cos(a) * 6} x2={112 + Math.sin(a) * (6 + 14 * blitz)} y2={66 - Math.cos(a) * (6 + 14 * blitz)} stroke={FARBEN.highlight} strokeWidth={4} opacity={blitz} />
            );
          })
        : null}
    </SVG>
  );
};

// Gebüsch: Busch wiegt sich leicht im Wind. Ereignis 1 (z. B. „Rascheln“): der Busch zuckt,
// Rascheln-Striche fliegen raus. Ereignis 2 (z. B. „Warnsignale“): zwei gelbe Augen leuchten im Busch,
// Alarm-Strahlen pulsieren danach weiter.
const Gebuesch: React.FC<GrafikProps> = ({ groesse, szene, versatz = 0 }) => {
  const { t } = useZeit();
  const p = useZeichnen(1.1);
  const tR = ereignis(szene, versatz, 0, 'Rascheln', 'Gefahr');
  const tA = ereignis(szene, versatz, 1, 'Warnsignale');
  const rascheln = ausschlag(t, tR, 0.9);
  const augen = ab(t, tA, 0.25);
  const alarm = tA !== null && t >= tA ? 0.55 + 0.45 * Math.abs(Math.sin((t - tA) * 4)) : 0;
  const wiegen = Math.sin(t * 1.6) * 2 + zucken(t, tR, 7);
  const blinzeln = (t % 2.7) > 2.6 ? 0.15 : 1;
  const BUSCH = 'M30 170 C18 150 26 124 50 122 C46 96 72 80 92 92 C100 66 136 66 144 92 C166 84 186 104 176 126 C192 136 188 164 170 170 Z';
  return (
    <SVG groesse={groesse}>
      <line x1="14" y1="172" x2="186" y2="172" stroke={FARBEN.neben} strokeWidth={5} opacity={0.5 * p} />
      <g transform={`rotate(${wiegen} 100 170)`}>
        <path d={BUSCH} stroke={FARBEN.akzent} strokeWidth={7} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
        {/* Blätter, die leicht flattern */}
        <g opacity={p} stroke={FARBEN.neben} strokeWidth={3.5}>
          {[[52, 146, -30], [70, 108, -15], [118, 86, 10], [158, 116, 30], [150, 152, 20], [44, 132, -40]].map(([x, y, w], i) => (
            <g key={i} transform={`rotate(${w + Math.sin(t * 3 + i) * 8 + rascheln * 20 * (i % 2 ? 1 : -1)} ${x} ${y})`}>
              <path d={`M${x} ${y} q7 -11 0 -22 q-7 11 0 22 Z`} />
              <line x1={x} y1={y} x2={x} y2={y - 16} />
            </g>
          ))}
        </g>
        {augen > 0 ? (
          <g opacity={augen}>
            <circle cx="86" cy="134" r={16} fill={FARBEN.highlight} opacity={0.18 * alarm} />
            <circle cx="116" cy="134" r={16} fill={FARBEN.highlight} opacity={0.18 * alarm} />
            <ellipse cx="86" cy="134" rx="7" ry={7 * blinzeln * augen} fill={FARBEN.highlight} />
            <ellipse cx="116" cy="134" rx="7" ry={7 * blinzeln * augen} fill={FARBEN.highlight} />
          </g>
        ) : null}
      </g>
      {/* Rascheln-Striche */}
      {rascheln > 0
        ? [[-1, 40], [-1, 10], [1, 40], [1, 10]].map(([seite, h], i) => (
            <line
              key={i}
              x1={100 + seite * (86 + 6)}
              y1={110 + h}
              x2={100 + seite * (86 + 6 + 18 * rascheln)}
              y2={110 + h - 6 * rascheln}
              stroke={FARBEN.neben}
              strokeWidth={4}
              opacity={rascheln}
            />
          ))
        : null}
      {/* Alarm-Strahlen über dem Busch */}
      {alarm > 0
        ? [-40, -14, 14, 40].map((w) => {
            const a = (w * Math.PI) / 180;
            return (
              <line key={w} x1={100 + Math.sin(a) * 76} y1={96 - Math.cos(a) * 76} x2={100 + Math.sin(a) * (76 + 16 * alarm)} y2={96 - Math.cos(a) * (76 + 16 * alarm)} stroke={FARBEN.highlight} strokeWidth={5} opacity={alarm} />
            );
          })
        : null}
    </SVG>
  );
};

// Buch: aufgeschlagenes Buch mit Textzeilen, alle paar Sekunden blättert eine Seite um.
// Ereignis 1 (z. B. „Buch“): schnelles Umblättern mit gelbem Funkeln. Ereignis 2 (optional): Stern über dem Buch leuchtet auf.
const Buch: React.FC<GrafikProps> = ({ groesse, szene, versatz = 0 }) => {
  const { t } = useZeit();
  const p = useZeichnen(1);
  const tB = ereignis(szene, versatz, 0, 'Buch');
  const tS = ereignis(szene, versatz, 1);
  const funkeln = ausschlag(t, tB, 0.9);
  const stern = ab(t, tS, 0.3);
  // Blättern: beim Ereignis schnell, sonst ruhig alle 3 s
  const ruhig = ((t + 1.5) % 3) / 3;
  const schnell = tB !== null && t >= tB && t < tB + 0.6 ? (t - tB) / 0.6 : null;
  const f = schnell ?? Math.min(1, Math.max(0, (ruhig - 0.55) / 0.35));
  const x = 100 + 76 * Math.cos(Math.PI * f);
  const seite = (ax: number) => `M100 74 Q${(100 + ax) / 2} 60 ${ax} 68 L${ax} 152 Q${(100 + ax) / 2} 142 100 156 Z`;
  const zeilen = (links: boolean) =>
    [88, 102, 116, 130].map((y, i) => (
      <line key={`${links}${y}`} x1={links ? 36 : 112} y1={y} x2={links ? 88 - (i % 2) * 14 : 164 - (i % 2) * 16} y2={y} stroke={FARBEN.neben} strokeWidth={4} opacity={0.6 * p} />
    ));
  const zacken = (cx: number, cy: number, r: number) =>
    Array.from({ length: 10 }, (_, i) => {
      const a = (Math.PI / 5) * i - Math.PI / 2;
      const rr = i % 2 === 0 ? r : r * 0.45;
      return `${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`;
    }).join(' ');
  return (
    <SVG groesse={groesse}>
      <path d={seite(24)} stroke={FARBEN.neben} strokeWidth={6} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
      <path d={seite(176)} stroke={FARBEN.neben} strokeWidth={6} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
      {zeilen(true)}
      {zeilen(false)}
      {p >= 1 && f > 0 && f < 1 ? <path d={seite(x)} fill={FARBEN.hintergrund} stroke={FARBEN.akzent} strokeWidth={6} /> : null}
      <line x1="100" y1="74" x2="100" y2="156" stroke={FARBEN.akzent} strokeWidth={6} opacity={p} />
      {funkeln > 0
        ? [[40, 54], [160, 50], [150, 168], [52, 170]].map(([fx, fy], i) => (
            <polygon key={i} points={zacken(fx, fy, 9 * funkeln)} fill={FARBEN.highlight} opacity={funkeln} />
          ))
        : null}
      <g opacity={stern > 0 ? stern : 0}>
        <circle cx="100" cy="34" r={20 + 3 * Math.sin(t * 4)} fill={FARBEN.highlight} opacity={0.2} />
        <polygon points={zacken(100, 34, 15 * stern)} fill={FARBEN.highlight} transform={`rotate(${t * 25} 100 34)`} />
      </g>
      <circle cx="100" cy="162" r={5 + Math.sin(t * 3)} fill={FARBEN.highlight} opacity={p} />
    </SVG>
  );
};

// Lupe: wandert langsam über eine Seite mit Zeilen und Bildern. Ereignis 1 (z. B. „Details“):
// Lupe wird größer, darunter funkelt ein gelbes Detail, das vorher nicht da war.
const Lupe: React.FC<GrafikProps> = ({ groesse, szene, versatz = 0 }) => {
  const { t } = useZeit();
  const p = useZeichnen(1);
  const tD = ereignis(szene, versatz, 0, 'Details');
  const fund = ab(t, tD, 0.3);
  const puls = ausschlag(t, tD, 0.8);
  const lx = 92 + Math.sin(t * 0.9) * 34 * (1 - 0.7 * fund) + 14 * fund;
  const ly = 96 + Math.cos(t * 1.3) * 18 * (1 - 0.7 * fund);
  const r = 30 + 8 * fund + 6 * puls;
  return (
    <SVG groesse={groesse}>
      <rect x="30" y="40" width="140" height="130" rx="10" stroke={FARBEN.neben} strokeWidth={6} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
      <g opacity={0.6 * p} stroke={FARBEN.neben} strokeWidth={4}>
        <line x1="46" y1="62" x2="120" y2="62" />
        <line x1="46" y1="78" x2="104" y2="78" />
        <circle cx="70" cy="122" r="16" />
        <path d="M96 140 l14 -24 l14 24 Z" />
      </g>
      <g opacity={fund}>
        <circle cx="106" cy="100" r={10 + 3 * Math.sin(t * 5)} fill={FARBEN.highlight} opacity={0.25} />
        <circle cx="106" cy="100" r="5" fill={FARBEN.highlight} />
      </g>
      <g opacity={p}>
        <circle cx={lx} cy={ly} r={r} stroke={FARBEN.akzent} strokeWidth={7} />
        <path d={`M${lx - r * 0.5} ${ly - r * 0.35} q${r * 0.2} ${-r * 0.3} ${r * 0.5} ${-r * 0.3}`} stroke={FARBEN.text} strokeWidth={3} opacity={0.7} />
        <line x1={lx + r * 0.72} y1={ly + r * 0.72} x2={lx + r * 0.72 + 30} y2={ly + r * 0.72 + 30} stroke={FARBEN.akzent} strokeWidth={9} />
      </g>
    </SVG>
  );
};


// Fragezeichen: großes Fragezeichen zeichnet sich, wippt dauerhaft, kleine Fragezeichen steigen auf.
// Ereignis 1 (z. B. „Warum?“): Schwall aus vielen Fragezeichen, gelber Punkt blitzt.
const FRAGE = 'M70 70 C70 42 90 30 104 30 C124 30 138 44 138 62 C138 82 120 88 108 98 C102 104 100 110 100 120';
const KLEIN = 'M-8 -8 C-8 -15 -3 -18 1 -18 C6 -18 9 -14 9 -10 C9 -5 4 -3 2 0 C1 1 0 3 0 5';
const Fragezeichen: React.FC<GrafikProps> = ({ groesse, szene, versatz = 0 }) => {
  const { t } = useZeit();
  const p = useZeichnen(1);
  const tW = ereignis(szene, versatz, 0, 'Warum');
  const schwall = tW !== null && t >= tW ? Math.min(1, (t - tW) / 1.6) : 0;
  const puls = ausschlag(t, tW, 0.8);
  const wippen = Math.sin(t * 2.2) * 6 + zucken(t, tW, 10);
  const klein = Array.from({ length: 9 }, (_, i) => {
    const zyklus = 3 + (i % 3);
    const phase = ((t + i * 0.7) % zyklus) / zyklus;
    const extra = i >= 4 ? schwall : 1;
    return { x: 30 + ((i * 37) % 140), y: 180 - phase * 160, o: Math.sin(Math.PI * phase) * extra * p, s: 0.8 + (i % 3) * 0.3 + puls * 0.4 };
  });
  return (
    <SVG groesse={groesse}>
      {klein.map((k, i) => (
        <g key={i} transform={`translate(${k.x} ${k.y}) scale(${k.s})`} opacity={k.o * 0.8}>
          <path d={KLEIN} stroke={i % 4 === 0 ? FARBEN.highlight : FARBEN.neben} strokeWidth={3.5} />
          <circle cx="0" cy="11" r="2.2" fill={i % 4 === 0 ? FARBEN.highlight : FARBEN.neben} />
        </g>
      ))}
      <g transform={`translate(100 100) rotate(${wippen}) scale(${1 + 0.12 * puls}) translate(-100 -100)`}>
        <path d={FRAGE} stroke={FARBEN.akzent} strokeWidth={14} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
        <circle cx="100" cy="150" r={(9 + 3 * puls) * p} fill={FARBEN.highlight} />
        <circle cx="100" cy="150" r={16 + 3 * Math.sin(t * 4)} fill={FARBEN.highlight} opacity={0.18 * p} />
      </g>
    </SVG>
  );
};

// Ampel: Gehäuse zeichnet sich, das rote Licht glüht und pulsiert. Ereignis 1 (z. B. „rot“): Rot blitzt auf.
// Ereignis 2 (z. B. „fahren“): Ampel springt über Gelb auf Grün.
const Ampel: React.FC<GrafikProps> = ({ groesse, szene, versatz = 0 }) => {
  const { t } = useZeit();
  const p = useZeichnen(1);
  const tR = ereignis(szene, versatz, 0, 'rot');
  const tG = ereignis(szene, versatz, 1, 'fahren');
  const blitzR = ausschlag(t, tR, 0.8);
  const gelb = tG !== null && t >= tG - 0.4 && t < tG ? 1 : 0;
  const gruen = ab(t, tG, 0.2);
  const glimmen = 0.75 + 0.25 * Math.sin(t * 3);
  const licht = (cy: number, farbe: string, an: number) => (
    <g>
      <circle cx="100" cy={cy} r="20" stroke={FARBEN.neben} strokeWidth={5} opacity={p} />
      {an > 0 ? <circle cx="100" cy={cy} r={30 + 4 * Math.sin(t * 4)} fill={farbe} opacity={0.2 * an} /> : null}
      <circle cx="100" cy={cy} r="15" fill={farbe} opacity={an} />
    </g>
  );
  const rot = (1 - gruen) * (gelb ? 0.6 : glimmen) * p;
  return (
    <SVG groesse={groesse}>
      <rect x="66" y="18" width="68" height="160" rx="18" stroke={FARBEN.akzent} strokeWidth={7} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
      <line x1="100" y1="178" x2="100" y2="196" stroke={FARBEN.akzent} strokeWidth={7} opacity={p} />
      {licht(52, '#F87171', Math.min(1, rot + blitzR))}
      {licht(98, FARBEN.highlight, gelb)}
      {licht(144, '#4ADE80', gruen * glimmen)}
    </SVG>
  );
};

// Sieb/Trichter: Formen fallen dauerhaft hinein. Gelbe Punkte (passt zur Meinung) fallen durch und leuchten,
// lila Formen prallen ab. Ereignis 1 (z. B. „passt“): gelbe Punkte glühen auf. Ereignis 2 (z. B. „übersiehst“):
// abprallende Formen verblassen fast ganz.
const Sieb: React.FC<GrafikProps> = ({ groesse, szene, versatz = 0 }) => {
  const { t } = useZeit();
  const p = useZeichnen(1);
  const tP = ereignis(szene, versatz, 0, 'passt');
  const tU = ereignis(szene, versatz, 1, 'übersiehst', 'nicht');
  const glut = ausschlag(t, tP, 0.9);
  const blass = 1 - 0.8 * ab(t, tU, 0.6);
  const teile = Array.from({ length: 8 }, (_, i) => {
    const zyklus = 2.4;
    const ph = ((t * 1 + i * 0.3) % zyklus) / zyklus;
    const gut = i % 3 === 0;
    const x0 = 60 + ((i * 29) % 80);
    if (gut) {
      const y = 10 + ph * 190;
      const x = y < 110 ? x0 + (100 - x0) * (y / 110) : 100;
      return { gut, x, y, o: Math.min(1, ph * 6) * (ph < 0.92 ? 1 : (1 - ph) * 12) };
    }
    const y = ph < 0.4 ? 10 + ph * 175 : 80 - (ph - 0.4) * 60;
    const seite = x0 < 100 ? -1 : 1;
    const x = ph < 0.4 ? x0 : x0 + seite * (ph - 0.4) * 160;
    return { gut, x, y, o: Math.min(1, ph * 6) * (1 - ph) * blass };
  });
  return (
    <SVG groesse={groesse}>
      <path d="M36 70 L164 70 L116 124 L116 150 L84 150 L84 124 Z" stroke={FARBEN.akzent} strokeWidth={7} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
      <g opacity={0.5 * p} stroke={FARBEN.neben} strokeWidth={3}>
        <line x1="56" y1="82" x2="144" y2="82" strokeDasharray="6 8" />
      </g>
      {teile.map((k, i) =>
        k.gut ? (
          <g key={i} opacity={k.o * p}>
            <circle cx={k.x} cy={k.y} r={13 + 6 * glut} fill={FARBEN.highlight} opacity={0.25} />
            <circle cx={k.x} cy={k.y} r={7 + 2 * glut} fill={FARBEN.highlight} />
          </g>
        ) : (
          <rect key={i} x={k.x - 7} y={k.y - 7} width="14" height="14" rx="3" stroke={FARBEN.neben} strokeWidth={4} opacity={k.o * p} transform={`rotate(${t * 120 + i * 40} ${k.x} ${k.y})`} />
        ),
      )}
      <circle cx="100" cy="178" r={16 + 4 * Math.sin(t * 3) + 10 * glut} fill={FARBEN.highlight} opacity={0.15 * p} />
    </SVG>
  );
};

// Kalender: 20 Tage als Raster, ein Tag mit rotem X pulsiert. Ereignis 1 (z. B. „zwanzig“): auf allen anderen Tagen
// zeichnen sich nacheinander Haken. Ereignis 2 (z. B. „auf“): Haken verblassen, das rote X wird größer.
const Kalender: React.FC<GrafikProps> = ({ groesse, szene, versatz = 0 }) => {
  const { t } = useZeit();
  const p = useZeichnen(1);
  const tZ = ereignis(szene, versatz, 0, 'zwanzig');
  const tA = ereignis(szene, versatz, 1, 'auf');
  const weg = ab(t, tA, 0.8);
  const ROT = '#F87171';
  const X_TAG = 7;
  const zellen = Array.from({ length: 20 }, (_, i) => ({ x: 46 + (i % 5) * 27, y: 84 + Math.floor(i / 5) * 25, i }));
  const xPuls = 1 + 0.12 * Math.sin(t * 5) + 0.4 * weg;
  return (
    <SVG groesse={groesse}>
      <rect x="26" y="40" width="148" height="140" rx="12" stroke={FARBEN.akzent} strokeWidth={7} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
      <line x1="26" y1="66" x2="174" y2="66" stroke={FARBEN.akzent} strokeWidth={6} opacity={p} />
      <line x1="62" y1="30" x2="62" y2="50" stroke={FARBEN.neben} strokeWidth={6} opacity={p} />
      <line x1="138" y1="30" x2="138" y2="50" stroke={FARBEN.neben} strokeWidth={6} opacity={p} />
      {zellen.map(({ x, y, i }) => {
        if (i === X_TAG) {
          return (
            <g key={i} transform={`translate(${x} ${y}) scale(${xPuls})`} opacity={p}>
              <circle r="13" fill={ROT} opacity={0.2} />
              <path d="M-7 -7 L7 7 M7 -7 L-7 7" stroke={ROT} strokeWidth={5} />
            </g>
          );
        }
        const h = tZ === null ? 0 : interpolate(t, [tZ + i * 0.05, tZ + i * 0.05 + 0.25], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
        const funkel = 0.15 * Math.sin(t * 3 + i);
        return (
          <g key={i} opacity={p}>
            <circle cx={x} cy={y} r="3" fill={FARBEN.neben} opacity={0.35 + funkel} />
            <path d={`M${x - 7} ${y} L${x - 2} ${y + 5} L${x + 8} ${y - 6}`} stroke={FARBEN.highlight} strokeWidth={4} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - h} opacity={(1 - 0.85 * weg) * h} />
          </g>
        );
      })}
    </SVG>
  );
};

// Kuckuck: Babygesicht, zwei Hände verdecken die Augen und gehen alle ~2,5 s auf und zu.
// Ereignis 1 (z. B. „Kuckuck“/„Treffer“): Hände fliegen auf, Gesicht strahlt, gelbe Funken.
const Kuckuck: React.FC<GrafikProps> = ({ groesse, szene, versatz = 0 }) => {
  const { t } = useZeit();
  const p = useZeichnen(1);
  const tK = ereignis(szene, versatz, 0, 'Kuckuck', 'Treffer');
  const funken = ausschlag(t, tK, 1);
  const zyklus = ((t + 0.6) % 2.5) / 2.5;
  const ruhig = zyklus < 0.45 ? 0 : zyklus < 0.55 ? (zyklus - 0.45) / 0.1 : zyklus < 0.9 ? 1 : 1 - (zyklus - 0.9) / 0.1;
  const offen = Math.max(ruhig, tK !== null && t >= tK && t < tK + 1.2 ? 1 : 0);
  const lachen = offen;
  const hand = (seite: number) => {
    const dx = seite * (offen * 46);
    const dy = offen * 14;
    return (
      <g transform={`translate(${dx} ${dy}) rotate(${seite * offen * 20} ${100 + seite * 22} 92)`}>
        <rect x={seite < 0 ? 64 : 102} y="74" width="34" height="38" rx="15" fill={FARBEN.hintergrund} stroke={FARBEN.akzent} strokeWidth={6} opacity={p} />
      </g>
    );
  };
  const zacken = (cx: number, cy: number, r: number) =>
    Array.from({ length: 10 }, (_, i) => {
      const a = (Math.PI / 5) * i - Math.PI / 2;
      const rr = i % 2 === 0 ? r : r * 0.45;
      return `${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`;
    }).join(' ');
  return (
    <SVG groesse={groesse}>
      <circle cx="100" cy="100" r="62" stroke={FARBEN.neben} strokeWidth={7} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
      <path d="M92 40 C96 30 108 30 106 40" stroke={FARBEN.neben} strokeWidth={5} opacity={p} />
      <g opacity={p}>
        <circle cx="80" cy="92" r="6" fill={FARBEN.text} />
        <circle cx="120" cy="92" r="6" fill={FARBEN.text} />
        <path d={`M80 124 Q100 ${126 + 16 * lachen} 120 124`} stroke={FARBEN.akzent} strokeWidth={6} />
        <circle cx="66" cy="114" r="7" fill={FARBEN.akzent} opacity={0.35 * lachen} />
        <circle cx="134" cy="114" r="7" fill={FARBEN.akzent} opacity={0.35 * lachen} />
      </g>
      {hand(-1)}
      {hand(1)}
      {funken > 0
        ? [[34, 40], [168, 46], [26, 150], [172, 154]].map(([fx, fy], i) => (
            <polygon key={i} points={zacken(fx, fy, 11 * funken)} fill={FARBEN.highlight} opacity={funken} />
          ))
        : null}
      <circle cx="100" cy="178" r={5 + Math.sin(t * 3)} fill={FARBEN.highlight} opacity={p} />
    </SVG>
  );
};

// Noten: Kopf im Profil, Noten kreisen in einer Endlosschleife um den Kopf.
// Ereignis 1 (z. B. „Schleife“/„Ohrwurm“): Kreis wird schneller und leuchtet gelb auf.
const Noten: React.FC<GrafikProps> = ({ groesse, szene, versatz = 0 }) => {
  const { t } = useZeit();
  const p = useZeichnen(1);
  const tS = ereignis(szene, versatz, 0, 'Schleife', 'Ohrwurm');
  const puls = ausschlag(t, tS, 1);
  const extra = tS !== null && t > tS ? Math.min(1.5, (t - tS) * 1.5) : 0;
  const winkel = t * 1.4 + extra * 2.5;
  const note = (i: number) => {
    const a = winkel + (i * Math.PI * 2) / 5;
    const x = 104 + Math.cos(a) * 70;
    const y = 96 + Math.sin(a) * 34;
    const gelb = i === 0 || puls > 0.3;
    const f = gelb ? FARBEN.highlight : FARBEN.neben;
    return (
      <g key={i} transform={`translate(${x} ${y}) scale(${0.9 + 0.3 * puls})`} opacity={p * (0.55 + 0.45 * Math.sin(a) ** 2)}>
        <ellipse cx="-5" cy="8" rx="7" ry="5.5" fill={f} transform="rotate(-20 -5 8)" />
        <line x1="1" y1="7" x2="1" y2="-14" stroke={f} strokeWidth={4} />
        {i % 2 === 0 ? <path d="M1 -14 Q10 -10 9 -2" stroke={f} strokeWidth={4} /> : null}
      </g>
    );
  };
  return (
    <SVG groesse={groesse}>
      <ellipse cx="104" cy="96" rx="70" ry="34" stroke={FARBEN.linie} strokeWidth={3} opacity={0.6 * p} strokeDasharray="4 10" />
      <path d={KOPF_LINKS} stroke={FARBEN.akzent} strokeWidth={7} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} transform="translate(30 0)" />
      {[0, 1, 2, 3, 4].map(note)}
      <circle cx="104" cy="96" r={8 + 8 * puls} fill={FARBEN.highlight} opacity={0.15 + 0.3 * puls} />
    </SVG>
  );
};

// Kuscheltier: Hase mit langen Ohren, atmet ruhig, ein Ohr wackelt ab und zu.
// Ereignis 1 (z. B. „Kuscheltier“/„eigenes“): Herz auf dem Bauch leuchtet gelb und schlägt.
const Kuscheltier: React.FC<GrafikProps> = ({ groesse, szene, versatz = 0 }) => {
  const { t } = useZeit();
  const p = useZeichnen(1.2);
  const tH = ereignis(szene, versatz, 0, 'Kuscheltier', 'eigenes');
  const herz = ab(t, tH, 0.4);
  const schlag = ausschlag(t, tH, 0.7) + (tH !== null && t > tH ? 0.15 * Math.max(0, Math.sin(t * 6)) : 0);
  const atmen = 1 + 0.03 * Math.sin(t * 2);
  const ohr = Math.sin(t * 1.7) > 0.85 ? Math.sin(t * 20) * 8 : 0;
  const strich = (d: string, farbe = FARBEN.neben) => <path d={d} stroke={farbe} strokeWidth={6} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />;
  return (
    <SVG groesse={groesse}>
      <g transform={`translate(100 120) scale(${atmen}) translate(-100 -120)`}>
        <g transform={`rotate(${-8 + ohr} 86 62)`}>{strich('M86 62 C70 40 70 10 82 8 C94 8 96 40 94 60', FARBEN.akzent)}</g>
        <g transform="rotate(10 114 62)">{strich('M106 60 C104 40 106 8 118 8 C130 10 130 40 114 62', FARBEN.akzent)}</g>
        <circle cx="100" cy="82" r="26" stroke={FARBEN.akzent} strokeWidth={7} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
        <g opacity={p}>
          <circle cx="91" cy="80" r="4" fill={FARBEN.text} />
          <circle cx="109" cy="80" r="4" fill={FARBEN.text} />
          <path d="M94 92 Q100 97 106 92" stroke={FARBEN.neben} strokeWidth={4} />
        </g>
        {strich('M78 104 C60 120 60 168 82 178 L118 178 C140 168 140 120 122 104')}
        {strich('M74 128 C58 124 52 136 60 144')}
        {strich('M126 128 C142 124 148 136 140 144')}
        <g transform={`translate(100 142) scale(${0.2 * herz * (1 + 0.3 * schlag)}) translate(-100 -105)`} opacity={herz}>
          <path d={HERZ} fill={FARBEN.highlight} />
        </g>
      </g>
      <circle cx="100" cy="142" r={22 + 4 * Math.sin(t * 3)} fill={FARBEN.highlight} opacity={0.12 * herz} />
    </SVG>
  );
};


const ZACKEN = (cx: number, cy: number, r: number) =>
  Array.from({ length: 10 }, (_, i) => {
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const rr = i % 2 === 0 ? r : r * 0.45;
    return `${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`;
  }).join(' ');

// Tür: Türrahmen, die Tür schwingt leicht hin und her, dahinter gelbes Licht.
// Ereignis 1 (z. B. „Tür“/„Küche“): Tür fliegt auf, über dem Rahmen platzt eine Gedankenblase mit Fragezeichen.
const Tuer: React.FC<GrafikProps> = ({ groesse, szene, versatz = 0 }) => {
  const { t } = useZeit();
  const p = useZeichnen(1.1);
  const tT = ereignis(szene, versatz, 0, 'Tür', 'Küche');
  const auf = ab(t, tT, 0.35);
  const blase = ab(t, tT === null ? null : tT + 0.25, 0.3);
  const wippen = 0.12 + 0.08 * Math.sin(t * 1.8);
  const offen = Math.min(0.85, wippen + auf * 0.7);
  const breite = 76 * Math.cos((offen * Math.PI) / 2);
  return (
    <SVG groesse={groesse}>
      <rect x="62" y="56" width="76" height="124" fill={FARBEN.neben} opacity={(0.12 + 0.4 * offen) * p} />
      <line x1="66" y1="178" x2={66 + 68 * offen} y2="178" stroke={FARBEN.highlight} strokeWidth={5} opacity={p * offen} />
      <path d="M56 182 V50 H144 V182" stroke={FARBEN.neben} strokeWidth={7} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
      <line x1="36" y1="182" x2="164" y2="182" stroke={FARBEN.neben} strokeWidth={5} opacity={0.6 * p} />
      <g opacity={p}>
        <path d={`M62 56 L${62 + breite} ${56 + 10 * offen} L${62 + breite} ${180 - 10 * offen} L62 180 Z`} fill={FARBEN.hintergrund} stroke={FARBEN.akzent} strokeWidth={6} />
        <circle cx={62 + breite * 0.85} cy="120" r="5" fill={FARBEN.akzent} />
      </g>
      <g opacity={blase} transform={`translate(150 30) scale(${0.6 + 0.4 * blase})`}>
        <circle cx="0" cy="0" r="22" fill={FARBEN.hintergrund} stroke={FARBEN.neben} strokeWidth={4} />
        <circle cx="-20" cy="28" r="5" fill={FARBEN.neben} />
        <path d="M-6 -8 C-6 -16 6 -16 6 -8 C6 -2 0 0 0 6" stroke={FARBEN.highlight} strokeWidth={5} />
        <circle cx="0" cy="13" r="3" fill={FARBEN.highlight} />
      </g>
      <circle cx="100" cy="194" r={4 + Math.sin(t * 3)} fill={FARBEN.highlight} opacity={p} />
    </SVG>
  );
};

// Fantasiefreund: Kind links, daneben ein gestrichelter, schimmernder Freund, der leicht schwebt.
// Ereignis 1 (z. B. „Freund“/„Fantasiefreund“): Der Freund leuchtet gelb auf, Funken sprühen.
const Fantasiefreund: React.FC<GrafikProps> = ({ groesse, szene, versatz = 0 }) => {
  const { t } = useZeit();
  const p = useZeichnen(1.1);
  const tF = ereignis(szene, versatz, 0, 'Freund', 'Fantasiefreund');
  const leuchten = ab(t, tF, 0.4);
  const funken = ausschlag(t, tF, 1);
  const schweben = 5 * Math.sin(t * 2);
  const schimmer = 0.45 + 0.25 * Math.sin(t * 3);
  const farbe = leuchten > 0.5 ? FARBEN.highlight : FARBEN.neben;
  return (
    <SVG groesse={groesse}>
      <g>
        <circle cx="62" cy="88" r="20" stroke={FARBEN.akzent} strokeWidth={7} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
        <path d="M62 110 V150 M62 150 L48 180 M62 150 L76 180 M62 122 L42 140" stroke={FARBEN.akzent} strokeWidth={7} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
        <path d={`M62 122 L${86 + 4 * Math.sin(t * 2)} ${128 + schweben / 2}`} stroke={FARBEN.akzent} strokeWidth={7} opacity={p} />
        <g opacity={p}>
          <circle cx="56" cy="86" r="3" fill={FARBEN.text} />
          <circle cx="68" cy="86" r="3" fill={FARBEN.text} />
          <path d="M55 95 Q62 101 69 95" stroke={FARBEN.neben} strokeWidth={3} />
        </g>
      </g>
      <g transform={`translate(0 ${schweben})`} opacity={p * Math.max(schimmer, leuchten)}>
        <circle cx="136" cy="78" r="22" stroke={farbe} strokeWidth={5} strokeDasharray="8 8" strokeDashoffset={-t * 20} />
        <path d="M136 102 C112 108 108 150 116 172 Q126 164 136 172 Q146 164 156 172 C164 150 160 108 136 102" stroke={farbe} strokeWidth={5} strokeDasharray="8 8" strokeDashoffset={-t * 20} />
        <circle cx="129" cy="76" r="3.5" fill={farbe} />
        <circle cx="143" cy="76" r="3.5" fill={farbe} />
        <path d="M128 86 Q136 92 144 86" stroke={farbe} strokeWidth={3} />
        <circle cx="136" cy="128" r={14 + 3 * Math.sin(t * 4)} fill={FARBEN.highlight} opacity={0.12 + 0.25 * leuchten} />
      </g>
      {funken > 0
        ? [[104, 40], [176, 46], [176, 130], [100, 150]].map(([fx, fy], i) => (
            <polygon key={i} points={ZACKEN(fx, fy, 9 * funken)} fill={FARBEN.highlight} opacity={funken} />
          ))
        : null}
    </SVG>
  );
};

// Auto: von vorne auf einer Straße, Mittelstreifen fließen auf uns zu, Auto wippt.
// Ereignis 1 (z. B. „Rückfahrt“/„Heimweg“): Scheinwerfer blitzen gelb, Tempo-Striche.
// Ereignis 2 (z. B. „grimmig“): Über den Scheinwerfern erscheinen böse Augenbrauen.
const Auto: React.FC<GrafikProps> = ({ groesse, szene, versatz = 0 }) => {
  const { t } = useZeit();
  const p = useZeichnen(1.1);
  const tA = ereignis(szene, versatz, 0, 'Rückfahrt', 'Heimweg');
  const tG = ereignis(szene, versatz, 1);
  const blitz = ausschlag(t, tA, 0.9);
  const boese = ab(t, tG, 0.3);
  const wipp = 2 * Math.sin(t * 9);
  const streifen = [0, 1, 2].map((i) => ((t * 0.9 + i / 3) % 1));
  return (
    <SVG groesse={groesse}>
      <path d="M86 112 L30 196 M114 112 L170 196" stroke={FARBEN.neben} strokeWidth={5} opacity={0.5 * p} />
      {streifen.map((s, i) => (
        <line key={i} x1="100" y1={116 + s * s * 70} x2="100" y2={122 + s * s * 80} stroke={FARBEN.neben} strokeWidth={2 + 6 * s} opacity={p * s} />
      ))}
      <g transform={`translate(0 ${wipp})`}>
        <path d="M48 120 L58 84 C62 72 70 66 82 66 H118 C130 66 138 72 142 84 L152 120 Z" fill={FARBEN.hintergrund} stroke={FARBEN.akzent} strokeWidth={7} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
        <path d="M66 86 L72 74 H128 L134 86 Z" stroke={FARBEN.neben} strokeWidth={4} opacity={p} />
        <rect x="40" y="118" width="120" height="34" rx="12" fill={FARBEN.hintergrund} stroke={FARBEN.akzent} strokeWidth={7} opacity={p} />
        <circle cx="64" cy="134" r="9" fill={blitz > 0.1 ? FARBEN.highlight : FARBEN.neben} opacity={p} />
        <circle cx="136" cy="134" r="9" fill={blitz > 0.1 ? FARBEN.highlight : FARBEN.neben} opacity={p} />
        <path d={`M84 140 Q100 ${148 - 14 * boese} 116 140`} stroke={FARBEN.neben} strokeWidth={4} opacity={p} />
        <g opacity={boese}>
          <line x1="52" y1="116" x2="76" y2="124" stroke={FARBEN.text} strokeWidth={6} />
          <line x1="148" y1="116" x2="124" y2="124" stroke={FARBEN.text} strokeWidth={6} />
        </g>
        <rect x="50" y="152" width="20" height="14" rx="4" fill={FARBEN.akzent} opacity={p} />
        <rect x="130" y="152" width="20" height="14" rx="4" fill={FARBEN.akzent} opacity={p} />
      </g>
      {blitz > 0 ? (
        <g opacity={blitz}>
          <circle cx="64" cy="134" r={24 * blitz} fill={FARBEN.highlight} opacity={0.3} />
          <circle cx="136" cy="134" r={24 * blitz} fill={FARBEN.highlight} opacity={0.3} />
          {[-1, 1].map((s) => (
            <g key={s}>
              <line x1={100 + s * 70} y1="70" x2={100 + s * 92} y2="58" stroke={FARBEN.highlight} strokeWidth={5} />
              <line x1={100 + s * 74} y1="96" x2={100 + s * 98} y2="92" stroke={FARBEN.highlight} strokeWidth={5} />
            </g>
          ))}
        </g>
      ) : null}
    </SVG>
  );
};

// Klippe: Tischkante, daneben eine Glasplatte über der Tiefe. Ein Baby krabbelt hin und her.
// Ereignis 1 (z. B. „Lächelte“): Gesicht auf der anderen Seite lächelt, Baby krabbelt auf das Glas.
// Ereignis 2 (z. B. „ängstlich“): Gesicht schaut ängstlich, Baby stoppt an der Kante, Stopp-Zeichen.
const Klippe: React.FC<GrafikProps> = ({ groesse, szene, versatz = 0 }) => {
  const { t } = useZeit();
  const p = useZeichnen(1.1);
  const tL = ereignis(szene, versatz, 0, 'Lächelte', 'Glasplatte');
  const tA = ereignis(szene, versatz, 1, 'ängstlich');
  const angst = ab(t, tA, 0.3);
  const lachen = ab(t, tL, 0.3) * (1 - angst);
  const ruhig = 46 + 14 * Math.sin(t * 1.6);
  const rueber = lachen * Math.min(1, (t - (tL ?? 0)) / 2.5);
  const x = angst > 0 ? 82 - 8 * angst : ruhig + rueber * 60;
  const krabbel = Math.sin(t * 10) * 3;
  return (
    <SVG groesse={groesse}>
      <path d="M14 120 H90 V190" stroke={FARBEN.neben} strokeWidth={6} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
      <line x1="90" y1="120" x2="186" y2="120" stroke={FARBEN.neben} strokeWidth={4} strokeDasharray="10 8" opacity={0.7 * p} />
      {[0, 1, 2].map((i) => (
        <path key={i} d={`M${104 + i * 26} 140 L${116 + i * 26} 186`} stroke={FARBEN.linie} strokeWidth={4} opacity={p} />
      ))}
      <g transform={`translate(${x} ${krabbel * 0.3})`} opacity={p}>
        <ellipse cx="0" cy="104" rx="18" ry="11" fill={FARBEN.hintergrund} stroke={FARBEN.akzent} strokeWidth={6} />
        <circle cx="20" cy="92" r="11" fill={FARBEN.hintergrund} stroke={FARBEN.akzent} strokeWidth={6} />
        <line x1={-10 + krabbel} y1="112" x2={-12 + krabbel} y2="118" stroke={FARBEN.akzent} strokeWidth={5} />
        <line x1={10 - krabbel} y1="112" x2={12 - krabbel} y2="118" stroke={FARBEN.akzent} strokeWidth={5} />
      </g>
      <g opacity={p}>
        <circle cx="166" cy="62" r="20" stroke={FARBEN.neben} strokeWidth={6} />
        <circle cx="159" cy="58" r="3" fill={FARBEN.text} />
        <circle cx="173" cy="58" r="3" fill={FARBEN.text} />
        <path d={`M157 ${70 + 2 * angst} Q166 ${70 + 8 * lachen - 6 * angst} 175 ${70 + 2 * angst}`} stroke={lachen > 0.5 ? FARBEN.highlight : FARBEN.neben} strokeWidth={4} />
        {angst > 0 ? <path d="M155 49 L162 52 M177 49 L170 52" stroke={FARBEN.text} strokeWidth={3} opacity={angst} /> : null}
      </g>
      {lachen > 0.3 ? <circle cx="166" cy="62" r={28 + 3 * Math.sin(t * 4)} fill={FARBEN.highlight} opacity={0.15 * lachen} /> : null}
      <g opacity={angst} transform={`translate(104 70) scale(${0.6 + 0.4 * angst})`}>
        <circle cx="0" cy="0" r="16" stroke={FARBEN.highlight} strokeWidth={5} />
        <line x1="-10" y1="0" x2="10" y2="0" stroke={FARBEN.highlight} strokeWidth={5} />
      </g>
    </SVG>
  );
};

// Steckdose: guckt erschrocken (zwei Löcher = Augen, Schlitz = Mund), blinzelt ab und zu.
// Ereignis 1 (z. B. „Gesichter“/„Steckdose“): Augen werden groß, gelber Ring blitzt auf.
const Steckdose: React.FC<GrafikProps> = ({ groesse, szene, versatz = 0 }) => {
  const { t } = useZeit();
  const p = useZeichnen(1);
  const tS = ereignis(szene, versatz, 0, 'Gesichter', 'Steckdose');
  const gross = ausschlag(t, tS, 1);
  const erkannt = ab(t, tS, 0.4);
  const blinzel = (t % 3.2) > 3.05 ? 0.15 : 1;
  const r = 9 + 6 * gross;
  return (
    <SVG groesse={groesse}>
      <rect x="40" y="40" width="120" height="120" rx="28" stroke={FARBEN.neben} strokeWidth={7} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
      <circle cx="100" cy="100" r="44" stroke={erkannt > 0.5 ? FARBEN.highlight : FARBEN.akzent} strokeWidth={6} opacity={p} />
      <g opacity={p}>
        <ellipse cx="84" cy="94" rx={r} ry={r * blinzel} fill={FARBEN.text} />
        <ellipse cx="116" cy="94" rx={r} ry={r * blinzel} fill={FARBEN.text} />
        <rect x="94" y="118" width="12" height={10 + 6 * gross} rx="5" fill={FARBEN.akzent} />
      </g>
      <circle cx="100" cy="100" r={60 + 22 * gross} stroke={FARBEN.highlight} strokeWidth={4} opacity={0.8 * gross} />
      <line x1="100" y1="160" x2="100" y2="186" stroke={FARBEN.neben} strokeWidth={5} opacity={0.5 * p} />
      <circle cx="100" cy="190" r={4 + Math.sin(t * 3)} fill={FARBEN.highlight} opacity={p} />
    </SVG>
  );
};


// Sandkiste: zwei Kinder buddeln nebeneinander, jedes mit eigener Schaufel.
// Ereignis 1 (z. B. „Parallelspiel“/„Schaufel“): Schaufeln leuchten gelb, gestrichelter Blick-Bogen zwischen den Köpfen (abschauen).
// Ereignis 2 (z. B. „miteinander“): Kinder rücken zusammen, Herz erscheint zwischen ihnen.
const Sandkiste: React.FC<GrafikProps> = ({ groesse, szene, versatz = 0 }) => {
  const { t } = useZeit();
  const p = useZeichnen(1.1);
  const tA = ereignis(szene, versatz, 0, 'Parallelspiel', 'Schaufel');
  const tM = ereignis(szene, versatz, 1, 'miteinander');
  const ab1 = ab(t, tA, 0.4);
  const nah = ab(t, tM, 0.8);
  const herz = ausschlag(t, tM, 1.4) * 0.5 + nah * 0.6;
  const kind = (cx: number, phase: number, spiegel: number) => {
    const grab = Math.sin(t * 5 + phase);
    const sx = cx + spiegel * (24 + 4 * grab);
    const sy = 150 + 6 * grab;
    return (
      <g>
        <circle cx={cx} cy="92" r="16" stroke={FARBEN.akzent} strokeWidth={7} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
        <path d={`M${cx} 108 V140 M${cx} 140 L${cx - 14} 160 M${cx} 140 L${cx + 14} 160 M${cx} 118 L${sx - spiegel * 6} ${sy - 18}`} stroke={FARBEN.akzent} strokeWidth={7} opacity={p} />
        <path d={`M${sx - spiegel * 6} ${sy - 18} L${sx} ${sy}`} stroke={ab1 > 0.5 ? FARBEN.highlight : FARBEN.neben} strokeWidth={6} opacity={p} />
        <ellipse cx={sx + spiegel * 2} cy={sy + 4} rx="8" ry="5" fill={ab1 > 0.5 ? FARBEN.highlight : FARBEN.neben} opacity={p} />
        <circle cx={cx - 5} cy="90" r="2.5" fill={FARBEN.text} opacity={p} />
        <circle cx={cx + 5} cy="90" r="2.5" fill={FARBEN.text} opacity={p} />
      </g>
    );
  };
  const links = 58 + 14 * nah;
  const rechts = 142 - 14 * nah;
  return (
    <SVG groesse={groesse}>
      <path d="M14 168 Q100 156 186 168 V186 H14 Z" stroke={FARBEN.neben} strokeWidth={6} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
      {[30, 70, 130, 170].map((x, i) => (
        <circle key={i} cx={x} cy={176 + 2 * Math.sin(t * 2 + i)} r="2.5" fill={FARBEN.neben} opacity={0.6 * p} />
      ))}
      {kind(links, 0, 1)}
      {kind(rechts, 1.2, -1)}
      <path d={`M${links + 14} 76 Q100 ${40 - 6 * Math.sin(t * 3)} ${rechts - 14} 76`} stroke={FARBEN.highlight} strokeWidth={4} strokeDasharray="6 8" strokeDashoffset={-t * 24} opacity={ab1 * (1 - nah)} />
      {herz > 0 ? (
        <g transform={`translate(100 ${58 - 4 * Math.sin(t * 3)}) scale(${0.22 * Math.min(1, herz)}) translate(-100 -100)`}>
          <path d={HERZ} fill={FARBEN.highlight} />
        </g>
      ) : null}
    </SVG>
  );
};

// Namensschild: „HALLO, ich heiße …“ mit Name, das Schild wackelt leicht.
// Ereignis 1 (z. B. „weg“/„vergessen“): Buchstaben fliegen davon und verblassen.
// Ereignis 2 (z. B. „Bedeutung“/„Bild“): Name kehrt gelb leuchtend zurück, Glühbirnen-Strahlen.
const Namensschild: React.FC<GrafikProps> = ({ groesse, szene, versatz = 0 }) => {
  const { t } = useZeit();
  const p = useZeichnen(1);
  const tW = ereignis(szene, versatz, 0, 'weg', 'vergessen');
  const tB = ereignis(szene, versatz, 1, 'Bedeutung', 'Bild');
  const zurueck = ab(t, tB, 0.6);
  const weg = ab(t, tW, 1.2) * (1 - zurueck);
  const strahl = ausschlag(t, tB, 1.2);
  const kipp = 3 * Math.sin(t * 1.8);
  const name = (szene?.momente?.[2] ?? 'LENA').toUpperCase().slice(0, 6);
  const buchst = name.split('');
  return (
    <SVG groesse={groesse}>
      <g transform={`rotate(${kipp} 100 100)`}>
        <rect x="26" y="48" width="148" height="104" rx="16" stroke={FARBEN.akzent} strokeWidth={7} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
        <path d="M26 82 H174" stroke={FARBEN.akzent} strokeWidth={5} opacity={p} />
        <text x="100" y="74" textAnchor="middle" fontFamily={SCHRIFT} fontWeight={900} fontSize="15" fill={FARBEN.neben} opacity={p}>HALLO, ICH BIN</text>
        {buchst.map((b, i) => {
          const x0 = 100 + (i - (buchst.length - 1) / 2) * 26;
          const flug = weg * (40 + i * 14);
          return (
            <text key={i} x={x0 + flug * 0.6} y={130 - flug + 4 * Math.sin(t * 3 + i) * weg} textAnchor="middle" fontFamily={SCHRIFT} fontWeight={900} fontSize="34" fill={zurueck > 0.5 ? FARBEN.highlight : FARBEN.text} opacity={p * (1 - weg * 0.95)}>
              {b}
            </text>
          );
        })}
        {weg > 0.6 ? <text x="100" y="132" textAnchor="middle" fontFamily={SCHRIFT} fontWeight={900} fontSize="36" fill={FARBEN.neben} opacity={(weg - 0.6) * 2.5}>???</text> : null}
      </g>
      {strahl > 0
        ? [0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
            const a = (Math.PI / 4) * i;
            return <line key={i} x1={100 + 92 * Math.cos(a)} y1={100 + 82 * Math.sin(a)} x2={100 + (92 + 18 * strahl) * Math.cos(a)} y2={100 + (82 + 18 * strahl) * Math.sin(a)} stroke={FARBEN.highlight} strokeWidth={5} opacity={strahl} />;
          })
        : null}
      <circle cx="100" cy="176" r={4 + Math.sin(t * 3)} fill={FARBEN.highlight} opacity={p} />
    </SVG>
  );
};

// Geschenk: Päckchen mit Schleife, Deckel wippt neugierig.
// Ereignis 1 (z. B. „Geschenke“): Deckel springt auf, Sterne fliegen heraus.
const Geschenk: React.FC<GrafikProps> = ({ groesse, szene, versatz = 0 }) => {
  const { t } = useZeit();
  const p = useZeichnen(1.1);
  const tG = ereignis(szene, versatz, 0, 'Geschenke', 'Geschenk');
  const auf = ausschlag(t, tG, 1.6);
  const offen = ab(t, tG, 0.3);
  const wipp = 3 * Math.abs(Math.sin(t * 2.4));
  const deckel = -(wipp + 34 * auf);
  return (
    <SVG groesse={groesse}>
      <rect x="44" y="96" width="112" height="84" rx="8" stroke={FARBEN.akzent} strokeWidth={7} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
      <line x1="100" y1="96" x2="100" y2="180" stroke={FARBEN.highlight} strokeWidth={7} opacity={p} />
      <g transform={`translate(0 ${deckel}) rotate(${-8 * auf} 40 92)`}>
        <rect x="36" y="76" width="128" height="22" rx="6" fill={FARBEN.hintergrund} stroke={FARBEN.akzent} strokeWidth={7} opacity={p} />
        <line x1="100" y1="76" x2="100" y2="98" stroke={FARBEN.highlight} strokeWidth={7} opacity={p} />
        <path d="M100 76 C84 52 64 60 76 72 C82 78 94 78 100 76 C106 78 118 78 124 72 C136 60 116 52 100 76" stroke={FARBEN.highlight} strokeWidth={6} opacity={p} />
      </g>
      {offen > 0 ? <ellipse cx="100" cy="94" rx={46 * offen} ry={10 * offen} fill={FARBEN.highlight} opacity={0.18 + 0.1 * Math.sin(t * 4)} /> : null}
      {auf > 0
        ? [[60, 40], [100, 24], [142, 40], [170, 70], [30, 70]].map(([sx, sy], i) => (
            <polygon key={i} points={ZACKEN(100 + (sx - 100) * (0.4 + 0.6 * (1 - auf)), 90 + (sy - 90) * (1.2 - 0.2 * auf), 9 * auf)} fill={FARBEN.highlight} opacity={auf} />
          ))
        : null}
      <circle cx={100 + 60 * Math.cos(t * 1.5)} cy={60 + 10 * Math.sin(t * 3)} r="4" fill={FARBEN.highlight} opacity={0.6 * p} />
    </SVG>
  );
};

// Sanduhr: Sand rieselt dauerhaft von oben nach unten.
// Ereignis 1 (z. B. „Sanduhr“/„Geduld“): Sanduhr dreht sich um und leuchtet gelb auf.
const Sanduhr: React.FC<GrafikProps> = ({ groesse, szene, versatz = 0 }) => {
  const { t } = useZeit();
  const p = useZeichnen(1);
  const tS = ereignis(szene, versatz, 0, 'Sanduhr', 'Geduld');
  const dreh = ab(t, tS, 0.7);
  const glanz = ausschlag(t, tS, 1.2);
  // Sand läuft immer nach unten (Bildschirm): vor dem Drehen normal, während des Drehens dreht der
  // Sand mit dem Glas mit, danach liegt er oben und rieselt wieder nach unten.
  const vorher = (z: number) => Math.min(1, (z % 8) / 7);
  const fDreh = tS !== null ? vorher(tS) : 0;
  const nachDreh = tS !== null && dreh >= 1;
  const f = nachDreh ? Math.min(1, 1 - fDreh + (t - (tS as number) - 0.7) / 7) : tS !== null && t > tS ? fDreh : vorher(t);
  const sandDreh = nachDreh ? 0 : 180 * dreh;
  const rieselt = !(tS !== null && t > tS && !nachDreh);
  const oben = 1 - f;
  const fall = (t * 2.2) % 1;
  return (
    <SVG groesse={groesse}>
      <g transform={`rotate(${180 * dreh} 100 100)`}>
        <path d="M60 30 H140 M60 170 H140" stroke={FARBEN.neben} strokeWidth={8} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
        <path d="M68 30 C68 70 94 86 94 100 C94 114 68 130 68 170 M132 30 C132 70 106 86 106 100 C106 114 132 130 132 170" stroke={glanz > 0.2 ? FARBEN.highlight : FARBEN.akzent} strokeWidth={7} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
      </g>
      <g transform={`rotate(${sandDreh} 100 100)`}>
        <path d={`M${100 - 26 * oben} ${92 - 40 * oben} Q100 ${88 - 40 * oben} ${100 + 26 * oben} ${92 - 40 * oben} L100 96 Z`} fill={FARBEN.highlight} opacity={0.85 * p} />
        <path d={`M${100 - 30 * f} 166 Q100 ${166 - 46 * f} ${100 + 30 * f} 166 Z`} fill={FARBEN.highlight} opacity={0.85 * p} />
        {rieselt && oben > 0.02 ? <line x1="100" y1="98" x2="100" y2={166 - 40 * f} stroke={FARBEN.highlight} strokeWidth={2.5} opacity={p} /> : null}
        {rieselt && oben > 0.02 ? <circle cx="100" cy={100 + fall * (64 - 40 * f)} r="3" fill={FARBEN.highlight} opacity={p} /> : null}
      </g>
      {glanz > 0 ? <circle cx="100" cy="100" r={80 + 20 * glanz} stroke={FARBEN.highlight} strokeWidth={4} opacity={0.8 * glanz} /> : null}
    </SVG>
  );
};

export const Grafik: React.FC<{ name?: GrafikName; groesse?: number; szene?: Szene; versatz?: number }> = ({
  name = 'keine',
  groesse = 520,
  szene,
  versatz = 0,
}) => {
  const { frame, fps, t } = useZeit();
  if (!name || name === 'keine') return null;
  const auftritt = spring({ frame, fps, config: { damping: 13, mass: 0.7 } });
  const schweben = Math.sin(t * 1.3) * 6;
  const inhalt = (() => {
    switch (name) {
      case 'gehirn':
        return <GehirnGross groesse={groesse} />;
      case 'gehirn-vorne':
        return <GehirnVorne groesse={groesse} />;
      case 'welle':
        return <Welle groesse={groesse} />;
      case 'sprechblase':
        return <Sprechblase groesse={groesse} />;
      case 'herz':
        return <Herz groesse={groesse} />;
      case 'handy':
        return <Handy groesse={groesse} />;
      case 'keks':
        return <Keks groesse={groesse} szene={szene} versatz={versatz} />;
      case 'zusammen':
        return <Zusammen groesse={groesse} szene={szene} versatz={versatz} />;
      case 'spielautomat':
        return <Spielautomat groesse={groesse} szene={szene} versatz={versatz} />;
      case 'stoppuhr':
        return <Stoppuhr groesse={groesse} szene={szene} versatz={versatz} />;
      case 'turm':
        return <Turm groesse={groesse} szene={szene} versatz={versatz} />;
      case 'scheinwerfer':
        return <Scheinwerfer groesse={groesse} szene={szene} versatz={versatz} />;
      case 'torte':
        return <Torte groesse={groesse} szene={szene} versatz={versatz} />;
      case 'stolpern':
        return <Stolpern groesse={groesse} szene={szene} versatz={versatz} />;
      case 'uhr':
        return <Uhr groesse={groesse} szene={szene} versatz={versatz} />;
      case 'akku':
        return <Akku groesse={groesse} szene={szene} versatz={versatz} />;
      case 'bett':
        return <Bett groesse={groesse} szene={szene} versatz={versatz} />;
      case 'sonne':
        return <Sonne groesse={groesse} szene={szene} versatz={versatz} />;
      case 'fernseher':
        return <Fernseher groesse={groesse} szene={szene} versatz={versatz} />;
      case 'muenzen':
        return <Muenzen groesse={groesse} szene={szene} versatz={versatz} />;
      case 'waage':
        return <Waage groesse={groesse} szene={szene} versatz={versatz} />;
      case 'teller':
        return <Teller groesse={groesse} szene={szene} versatz={versatz} />;
      case 'wegweiser':
        return <Wegweiser groesse={groesse} szene={szene} versatz={versatz} />;
      case 'koepfe':
        return <Koepfe groesse={groesse} szene={szene} versatz={versatz} />;
      case 'gucken':
        return <Gucken groesse={groesse} szene={szene} versatz={versatz} />;
      case 'gebuesch':
        return <Gebuesch groesse={groesse} szene={szene} versatz={versatz} />;
      case 'buch':
        return <Buch groesse={groesse} szene={szene} versatz={versatz} />;
      case 'lupe':
        return <Lupe groesse={groesse} szene={szene} versatz={versatz} />;
      case 'fragezeichen':
        return <Fragezeichen groesse={groesse} szene={szene} versatz={versatz} />;
      case 'ampel':
        return <Ampel groesse={groesse} szene={szene} versatz={versatz} />;
      case 'sieb':
        return <Sieb groesse={groesse} szene={szene} versatz={versatz} />;
      case 'kalender':
        return <Kalender groesse={groesse} szene={szene} versatz={versatz} />;
      case 'kuckuck':
        return <Kuckuck groesse={groesse} szene={szene} versatz={versatz} />;
      case 'noten':
        return <Noten groesse={groesse} szene={szene} versatz={versatz} />;
      case 'kuscheltier':
        return <Kuscheltier groesse={groesse} szene={szene} versatz={versatz} />;
      case 'tuer':
        return <Tuer groesse={groesse} szene={szene} versatz={versatz} />;
      case 'fantasiefreund':
        return <Fantasiefreund groesse={groesse} szene={szene} versatz={versatz} />;
      case 'auto':
        return <Auto groesse={groesse} szene={szene} versatz={versatz} />;
      case 'klippe':
        return <Klippe groesse={groesse} szene={szene} versatz={versatz} />;
      case 'steckdose':
        return <Steckdose groesse={groesse} szene={szene} versatz={versatz} />;
      case 'sandkiste':
        return <Sandkiste groesse={groesse} szene={szene} versatz={versatz} />;
      case 'namensschild':
        return <Namensschild groesse={groesse} szene={szene} versatz={versatz} />;
      case 'geschenk':
        return <Geschenk groesse={groesse} szene={szene} versatz={versatz} />;
      case 'sanduhr':
        return <Sanduhr groesse={groesse} szene={szene} versatz={versatz} />;
      default:
        return null;
    }
  })();
  return <div style={{ transform: `translateY(${schweben}px) scale(${0.6 + 0.4 * auftritt})` }}>{inhalt}</div>;
};
