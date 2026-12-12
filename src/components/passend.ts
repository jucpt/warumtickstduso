import { SCHRIFT } from '../brand';

// Misst Text im Browser (gleiche Schrift wie im Video) und liefert eine Schriftgröße,
// bei der der Text sicher in die angegebene Breite passt. So kann kein Sticker mehr
// über den Bildrand ragen, egal wie lang das Wort ist.
let ctx: CanvasRenderingContext2D | null = null;

export const textBreite = (text: string, px: number, letterSpacing = 0, gewicht = 800): number => {
  if (typeof document !== 'undefined') {
    ctx = ctx ?? document.createElement('canvas').getContext('2d');
  }
  if (!ctx) return text.length * px * 0.82 + letterSpacing * text.length; // vorsichtige Schätzung
  ctx.font = `${gewicht} ${px}px ${SCHRIFT}`;
  return ctx.measureText(text).width + letterSpacing * text.length;
};

// Größte Schriftgröße <= wunsch, bei der breite(px) <= maxBreite (5 % Puffer).
export const passendeGroesse = (wunsch: number, maxBreite: number, breite: (px: number) => number): number => {
  const b = breite(wunsch) * 1.05;
  if (b <= maxBreite) return wunsch;
  return Math.floor(wunsch * (maxBreite / b));
};
