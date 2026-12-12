import React from 'react';
import { AbsoluteFill, Freeze, random, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { FARBEN, INHALT_BREITE, RAND, SCHRIFT } from '../brand';
import { Effekt, Szene } from '../types';
import { wortStart, wortZeiten } from './momente';
import { Sound } from './Sound';
import { passendeGroesse, textBreite } from './passend';

// „Boom“-Modus (nur wenn die Folge `boom: true` hat): Effekte, die auf gesprochene Wörter knallen,
// Jump-Cut-Zooms etwa alle 2 Sekunden und harte Übergänge. Farben und Schrift bleiben aus brand.ts.

const zeitVon = (szene: Szene, e: Effekt): number | null => e.bei ?? wortStart(szene, e.wort);

/** Zeitpunkte für Jump-Cut-Zooms: Beginn einer neuen Wortgruppe, mindestens ~2 s auseinander. */
const jumpCuts = (szene: Szene): number[] => {
  const w = wortZeiten(szene);
  const out: number[] = [];
  let letzte = 0.6;
  for (let i = 1; i < w.length; i++) {
    const neueGruppe = /[.,!?:;–]$/.test(w[i - 1].wort) || w[i].start - w[i - 1].ende > 0.2;
    if (neueGruppe && w[i].start - letzte >= 1.8) {
      out.push(w[i].start);
      letzte = w[i].start;
    }
  }
  return out;
};

const abklingen = (t: number, t0: number | null, dauer: number) => {
  if (t0 === null || t < t0) return 0;
  const x = (t - t0) / dauer;
  return x >= 1 ? 0 : (1 - x) ** 2;
};

const oberkanteChips = (szene: Szene) => {
  if (szene.typ === 'merke') return szene.grafik && szene.grafik !== 'keine' ? 1220 : 1040;
  if (szene.typ === 'beispiel') return 1205;
  return 1180;
};

export const BoomBuehne: React.FC<{ szene: Szene; index: number; dauerFrames: number; children: React.ReactNode }> = ({
  szene,
  index,
  dauerFrames,
  children,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const effekte = (szene.effekte ?? []).map((e) => ({ ...e, t0: zeitVon(szene, e) }));

  // Wackeln: von wackeln, einschlag, slam, stempel
  let wackel = 0;
  let punch = 0;
  for (const e of effekte) {
    if (e.art === 'wackeln') wackel += 18 * abklingen(t, e.t0, 0.4);
    if (e.art === 'einschlag') {
      wackel += 14 * abklingen(t, e.t0, 0.35);
      punch += 0.1 * abklingen(t, e.t0, 0.5);
    }
    if (e.art === 'slam' || e.art === 'stempel') wackel += 12 * abklingen(t, e.t0 === null ? null : e.t0 + 0.08, 0.3);
    if (e.art === 'glitch') wackel += 22 * abklingen(t, e.t0, 0.35);
  }
  const dx = (random(`bx${index}-${frame}`) - 0.5) * wackel;
  const dy = (random(`by${index}-${frame}`) - 0.5) * wackel;

  // Jump-Cut: harter Wechsel zwischen zwei Bildausschnitten
  const cuts = jumpCuts(szene);
  const stufe = cuts.filter((c) => c <= t).length;
  const jump = stufe % 2 === 1 ? 1.07 : 1;
  const ursprungY = stufe % 2 === 1 ? (stufe % 4 === 1 ? '42%' : '58%') : '50%';

  // Freeze: Bild steht, wird blasser und zoomt langsam heran, Riser läuft
  const freeze = effekte.find((e) => e.art === 'freeze');
  const fStart = freeze?.t0 ?? null;
  const fEnde = freeze ? wortStart(szene, freeze.bis) ?? (fStart ?? 0) + 0.6 : null;
  const imFreeze = fStart !== null && fEnde !== null && t >= fStart && t < fEnde;
  const freezeZoom = imFreeze && fStart !== null ? 1 + 0.08 * ((t - fStart) / Math.max(0.1, (fEnde ?? 0) - fStart)) : 1;

  // Blitz: weißer Flash (auch bei jedem Szenenstart außer dem ersten)
  let blitz = index > 0 ? 0.35 * abklingen(t, 0, 0.12) : 0;
  for (const e of effekte) if (e.art === 'blitz') blitz += 0.45 * abklingen(t, e.t0, 0.25);

  const glitch = effekte.find((e) => e.art === 'glitch');
  const glitchStaerke = glitch ? abklingen(t, glitch.t0, 0.45) : 0;

  return (
    <>
      <AbsoluteFill
        style={{
          transform: `translate(${dx}px, ${dy}px) scale(${jump * (1 + punch) * freezeZoom})`,
          transformOrigin: `50% ${ursprungY}`,
          filter: imFreeze ? 'saturate(0.35) brightness(0.8)' : undefined,
        }}
      >
        {fStart !== null && fEnde !== null ? (
          <Freeze frame={Math.round(fStart * fps)} active={(f) => f >= Math.round(fStart * fps) && f < Math.round(fEnde * fps)}>
            {children}
          </Freeze>
        ) : (
          children
        )}
      </AbsoluteFill>

      {glitchStaerke > 0 ? <Glitch staerke={glitchStaerke} index={index} /> : null}

      {effekte.map((e, i) => {
        if (e.t0 === null) return null;
        const f0 = Math.round(e.t0 * fps);
        switch (e.art) {
          case 'slam':
            return (
              <React.Fragment key={i}>
                <Sound name="einschlag" bei={f0} />
                <Slam text={e.text ?? ''} f0={f0} />
              </React.Fragment>
            );
          case 'stempel':
            return (
              <React.Fragment key={i}>
                <Sound name="einschlag" bei={f0} lautstaerke={0.5} />
                <Stempel text={e.text ?? ''} f0={f0} />
              </React.Fragment>
            );
          case 'wackeln':
          case 'einschlag':
            return <Sound key={i} name="einschlag" bei={f0} lautstaerke={e.art === 'wackeln' ? 0.4 : 0.55} />;
          case 'blitz':
            return <Sound key={i} name="pop" bei={f0} />;
          case 'freeze':
            return <Sound key={i} name="riser" bei={Math.max(0, f0 - 6)} />;
          case 'glitch':
            return <Sound key={i} name="einschlag" bei={f0} lautstaerke={0.35} />;
          default:
            return null;
        }
      })}

      <Chips szene={szene} effekte={effekte.filter((e) => e.art === 'chip')} dauerFrames={dauerFrames} />

      {blitz > 0 ? <AbsoluteFill style={{ backgroundColor: '#FFFFFF', opacity: Math.min(0.6, blitz) }} /> : null}
    </>
  );
};

// Riesiges Wort, das mit Überschwung reinknallt und nach ~1 s wieder rausfliegt.
const Slam: React.FC<{ text: string; f0: number }> = ({ text, f0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const f = frame - f0;
  if (f < 0 || f > 34) return null;
  const s = spring({ frame: f, fps, config: { damping: 9, mass: 0.5 } });
  const raus = f > 26 ? (f - 26) / 8 : 0;
  const lang = text.length > 6;
  const umbrechen = lang && text.trim().includes(' ');
  const start = lang ? 1.2 : 2.6;
  const scale = (start - (start - 1) * s) * (1 + raus * (lang ? 0.25 : 0.6));
  // Größe wird gemessen: das längste Wort (bzw. der ganze Text ohne Umbruch) muss im Ruhezustand
  // in 92 % des Inhaltsbereichs passen, inklusive Schatten-Puffer.
  const maxBreite = INHALT_BREITE * 0.92;
  const teile = umbrechen ? text.split(/\s+/) : [text];
  const groesse = passendeGroesse(lang ? 150 : 280, maxBreite, (px) => Math.max(...teile.map((w) => textBreite(w, px, -2))));
  return (
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', opacity: 1 - raus }}>
      <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(circle at 50% 50%, ${FARBEN.hintergrund}EE 0%, ${FARBEN.hintergrund}99 45%, transparent 75%)` }} />
      <div
        style={{
          fontFamily: SCHRIFT,
          fontWeight: 800,
          fontSize: groesse,
          letterSpacing: -2,
          lineHeight: 1.02,
          textAlign: 'center',
          maxWidth: umbrechen ? maxBreite : undefined,
          color: FARBEN.highlight,
          textShadow: `0 10px 0 ${FARBEN.flaeche}, 0 0 60px rgba(250, 204, 21, 0.45)`,
          transform: `scale(${scale}) rotate(${(1 - s) * -6}deg)`,
          marginRight: RAND.rechts - RAND.links,
          whiteSpace: umbrechen ? 'normal' : 'nowrap',
        }}
      >
        {text}
      </div>
    </AbsoluteFill>
  );
};

// Stempel, der schräg aufs Bild knallt und bis zum Szenenende bleibt.
const Stempel: React.FC<{ text: string; f0: number }> = ({ text, f0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const f = frame - f0;
  if (f < 0) return null;
  const s = spring({ frame: f, fps, config: { damping: 12, mass: 0.4 } });
  // Gemessen: Rahmen (Text + Polster 80 + Rand 20), um 12° gedreht, muss in den Inhaltsbereich passen.
  const groesse = passendeGroesse(124, INHALT_BREITE * 0.95, (px) => {
    const w = textBreite(text, px, 4) + 100;
    const h = px * 1.36 + 36;
    return w * Math.cos(Math.PI / 15) + h * Math.sin(Math.PI / 15);
  });
  return (
    <div
      style={{
        position: 'absolute',
        top: 760,
        left: RAND.links,
        width: INHALT_BREITE,
        display: 'flex',
        justifyContent: 'center',
      }}
    >
      <div
        style={{
          fontFamily: SCHRIFT,
          fontWeight: 800,
          fontSize: groesse,
          letterSpacing: 4,
          whiteSpace: 'nowrap',
          color: FARBEN.highlight,
          padding: '8px 40px',
          border: `10px solid ${FARBEN.highlight}`,
          borderRadius: 24,
          backgroundColor: `${FARBEN.hintergrund}D9`,
          transform: `scale(${3 - 2 * s}) rotate(-12deg)`,
          opacity: Math.min(1, s * 2),
        }}
      >
        {text}
      </div>
    </div>
  );
};

// Kleine Etiketten, die nacheinander auf das gesprochene Wort aufpoppen und stehen bleiben.
const Chips: React.FC<{ szene: Szene; effekte: (Effekt & { t0: number | null })[]; dauerFrames: number }> = ({ szene, effekte }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (!effekte.length) return null;
  return (
    <div
      style={{
        position: 'absolute',
        top: oberkanteChips(szene),
        left: RAND.links,
        width: INHALT_BREITE,
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        gap: 16,
      }}
    >
      {effekte.map((e, i) => {
        if (e.t0 === null) return null;
        const f0 = Math.round(e.t0 * fps);
        const s = spring({ frame: frame - f0, fps, config: { damping: 9, mass: 0.45 } });
        return (
          <React.Fragment key={i}>
            <Sound name="pop" bei={f0} lautstaerke={0.45} />
            <div
              style={{
                fontFamily: SCHRIFT,
                fontWeight: 800,
                fontSize: 44,
                padding: '10px 26px',
                borderRadius: 999,
                backgroundColor: i % 2 === 0 ? FARBEN.akzent : FARBEN.highlight,
                color: FARBEN.hintergrund,
                transform: `scale(${s}) rotate(${(1 - s) * (i % 2 ? 10 : -10)}deg)`,
                opacity: frame < f0 ? 0 : 1,
              }}
            >
              {e.text}
            </div>
          </React.Fragment>
        );
      })}
    </div>
  );
};

// Kurzer Bildstörungs-Effekt: verschobene Streifen in Markenfarben.
const Glitch: React.FC<{ staerke: number; index: number }> = ({ staerke, index }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {Array.from({ length: 9 }).map((_, i) => {
        const y = random(`gy${index}-${frame}-${i}`) * 1920;
        const h = 8 + random(`gh${index}-${frame}-${i}`) * 60;
        const x = (random(`gx${index}-${frame}-${i}`) - 0.5) * 240 * staerke;
        const farbe = i % 3 === 0 ? FARBEN.highlight : i % 3 === 1 ? FARBEN.akzent : FARBEN.neben;
        return (
          <div
            key={i}
            style={{ position: 'absolute', top: y, left: x, width: 1080, height: h, backgroundColor: farbe, opacity: 0.35 * staerke, mixBlendMode: 'screen' }}
          />
        );
      })}
    </AbsoluteFill>
  );
};
