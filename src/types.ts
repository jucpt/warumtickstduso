export type GrafikName =
  | 'gehirn'
  | 'gehirn-vorne'
  | 'welle'
  | 'sprechblase'
  | 'herz'
  | 'handy'
  | 'keks'
  | 'zusammen'
  | 'spielautomat'
  | 'stoppuhr'
  | 'turm'
  | 'scheinwerfer'
  | 'torte'
  | 'stolpern'
  | 'uhr'
  | 'akku'
  | 'bett'
  | 'sonne'
  | 'fernseher'
  | 'muenzen'
  | 'waage'
  | 'teller'
  | 'wegweiser'
  | 'koepfe'
  | 'gucken'
  | 'gebuesch'
  | 'buch'
  | 'lupe'
  | 'fragezeichen'
  | 'ampel'
  | 'sieb'
  | 'kalender'
  | 'kuckuck'
  | 'noten'
  | 'kuscheltier'
  | 'tuer'
  | 'fantasiefreund'
  | 'auto'
  | 'klippe'
  | 'steckdose'
  | 'sandkiste'
  | 'namensschild'
  | 'geschenk'
  | 'sanduhr'
  | 'keine';

export type SzenenTyp = 'hook' | 'schritt' | 'beispiel' | 'merke' | 'outro';

export type Wort = { wort: string; start: number; ende: number };

export type Szene = {
  typ: SzenenTyp;
  /** Text, der groß im Bild steht */
  titel: string;
  /** Teil des Titels, der gelb hervorgehoben wird (genau so geschrieben wie im Titel) */
  highlight?: string;
  grafik?: GrafikName;
  /** Optional: gesprochene Wörter, bei denen die Grafik reagiert (Reihenfolge je Grafik, siehe CLAUDE.md) */
  momente?: string[];
  /** Optional: Standard-Zeitpunkt für das erste Grafik-Ereignis, wenn das Highlight nicht gesprochen wird */
  betonung?: string;
  /** Was gesprochen wird – daraus entstehen die Untertitel */
  sprechtext: string;
  /** Länge in Sekunden (wird von `npm run stimme` automatisch gesetzt) */
  dauer: number;
  /** Pfad unter public/, z. B. audio/folge-01/szene-1.mp3 */
  audio?: string;
  /** Wort-Zeitstempel in Sekunden ab Szenenbeginn (von `npm run stimme`) */
  woerter?: Wort[];
  /** Optional: zweiter Teil einer geteilten Szene (gleiche Schrittnummer, kein erneutes Klick/Ding) */
  fortsetzung?: boolean;
  /** Optional („Boom“-Folgen): Effekte, die auf gesprochene Wörter knallen */
  effekte?: Effekt[];
};

export type EffektArt = 'slam' | 'stempel' | 'chip' | 'wackeln' | 'einschlag' | 'blitz' | 'freeze' | 'glitch';

export type Effekt = {
  art: EffektArt;
  /** Gesprochenes Wort, bei dem der Effekt startet */
  wort?: string;
  /** Alternativ: Sekunde ab Szenenbeginn */
  bei?: number;
  /** Nur bei freeze: Wort, bei dem das Bild weiterläuft */
  bis?: string;
  /** Text für slam, stempel, chip */
  text?: string;
};

export type Folge = {
  nummer: number;
  thema: string;
  /** Optionale Hintergrundmusik unter public/, z. B. musik/ruhig.mp3 */
  musik?: string;
  /** Optional: Variante neben der normalen Fassung, z. B. "boom" → Composition Folge-06-boom */
  variante?: string;
  /** Optional: Boom-Modus (schnellere Übergänge, Jump-Cut-Zooms, Effekte aus `effekte`) */
  boom?: boolean;
  szenen: Szene[];
};
