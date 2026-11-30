# Julis Aufnahmen (eine WAV pro Szene) für eine Folge vorbereiten:
# Stille am Anfang/Ende kürzen, lange Pausen auf max. 0,3 s, -19,3 LUFS, MP3 44,1 kHz mono 160 kbit/s,
# Wort-Zeiten schätzen (Sprechabschnitte per Pausenerkennung, Wörter darin nach Länge verteilt).
# Aufruf: python3 scripts/aufnahme/schneiden.py 07 [boom]
import json, re, subprocess, sys
import numpy as np

nr = sys.argv[1]; variante = sys.argv[2] if len(sys.argv) > 2 else None
SR = 48000
json_pfad = f"src/folgen/folge-{nr}{'-' + variante if variante else ''}.json"
folge = json.load(open(json_pfad))
wav_ordner = f"public/audio/folge-{nr}/adobe-verbessert"

def dec(f):
    return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-ar", str(SR), "-ac", "1", "-f", "f32le", "-"], capture_output=True).stdout, dtype=np.float32).copy()

def sprechabschnitte(x, schwelle_db=-40, min_pause=0.25):
    fen = int(0.01 * SR)
    n = len(x) // fen
    rms = np.sqrt((x[: n * fen].reshape(n, fen) ** 2).mean(1) + 1e-12)
    laut = 20 * np.log10(rms) > schwelle_db
    abschn = []; i = 0
    while i < n:
        if laut[i]:
            j = i
            while j < n and laut[j]: j += 1
            abschn.append([i * 0.01, j * 0.01]); i = j
        else: i += 1
    # kurze Lücken schließen, Mini-Geräusche weg
    zus = []
    for a in abschn:
        if zus and a[0] - zus[-1][1] < min_pause: zus[-1][1] = a[1]
        else: zus.append(a)
    return [a for a in zus if a[1] - a[0] > 0.08]

def kuerzen(x, abschn, vor=0.12, nach=0.3, max_pause=0.3):
    """Baut neues Audio: kurze Stille vorne, Pausen gedeckelt. Gibt Audio und neue Abschnittszeiten zurück."""
    teile = []; neu = []; t = 0.0
    teile.append(np.zeros(int(vor * SR), np.float32)); t += vor
    for k, (a, b) in enumerate(abschn):
        a0 = max(0, a - 0.03); b0 = min(len(x) / SR, b + 0.05)
        seg = x[int(a0 * SR): int(b0 * SR)]
        neu.append([t + (a - a0), t + (a - a0) + (b - a)])
        teile.append(seg); t += len(seg) / SR
        if k + 1 < len(abschn):
            pause = min(max_pause, abschn[k + 1][0] - b - 0.08)
            pause = max(0.06, pause)
            teile.append(np.zeros(int(pause * SR), np.float32)); t += pause
    teile.append(np.zeros(int(nach * SR), np.float32))
    return np.concatenate(teile), neu

def gewicht(w):
    return len(re.sub(r"[^\wäöüß]", "", w)) + 2.5

def zuordnen(woerter, abschn):
    """DP: zusammenhängende Wortgruppen auf Sprechabschnitte verteilen."""
    n, m = len(woerter), len(abschn)
    g = np.array([gewicht(w) for w in woerter]); G = np.concatenate([[0], np.cumsum(g)])
    d = np.array([b - a for a, b in abschn]); D = d.sum()
    satzende = [bool(re.search(r"[.,:;?!…“]$", w)) for w in woerter]
    INF = 1e9
    kosten = np.full((m + 1, n + 1), INF); weg = np.zeros((m + 1, n + 1), int); kosten[0, 0] = 0
    for k in range(1, m + 1):
        for j in range(k, n - (m - k) + 1):
            for i in range(k - 1, j):
                if kosten[k - 1, i] >= INF: continue
                anteil = (G[j] - G[i]) / G[n]
                c = kosten[k - 1, i] + ((anteil - d[k - 1] / D) * 10) ** 2 + (0 if (j == n or satzende[j - 1]) else 0.6)
                if c < kosten[k, j]: kosten[k, j] = c; weg[k, j] = i
    # wenn weniger Wörter als Abschnitte nicht möglich: fällt nicht an
    grenzen = []; j = n
    for k in range(m, 0, -1):
        i = weg[k, j]; grenzen.append((i, j)); j = i
    return grenzen[::-1]

def wortzeiten(woerter, abschn):
    if len(abschn) > len(woerter):
        abschn = [[abschn[0][0], abschn[-1][1]]]
    out = []
    for (i, j), (a, b) in zip(zuordnen(woerter, abschn), abschn):
        gr = [gewicht(w) for w in woerter[i:j]]; s = sum(gr); t = a
        for w, gw in zip(woerter[i:j], gr):
            e = t + (b - a) * gw / s
            out.append({"wort": w, "start": round(t, 2), "ende": round(e, 2)}); t = e
    return out

def lufs(f):
    o = subprocess.run(["ffmpeg", "-nostats", "-i", f, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
    I = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", o)[-1]); P = float(re.findall(r"Peak:\s+(-?[\d.]+) dBFS", o)[-1])
    return I, P

# Szenen den Aufnahmen zuordnen: Fortsetzungen teilen sich die WAV der vorigen Szene
gruppen = []
for idx, sz in enumerate(folge["szenen"]):
    if sz.get("fortsetzung"): gruppen[-1].append(idx)
    else: gruppen.append([idx])

for nummer, gruppe in enumerate(gruppen, 1):
    x = dec(f"{wav_ordner}/szene-{nummer}.wav")
    abschn = sprechabschnitte(x)
    teile_szenen = [folge["szenen"][i] for i in gruppe]
    if len(gruppe) == 1:
        stuecke = [(teile_szenen[0], abschn)]
    else:
        # an der Pause teilen, deren Lage am besten zum Wortanteil passt
        alle = []; grenzen_w = []
        for sz in teile_szenen:
            w = sz["sprechtext"].split(); alle += w; grenzen_w.append(len(alle))
        zuo = zuordnen(alle, abschn)
        stuecke = []; start = 0
        for sz, gw in zip(teile_szenen, grenzen_w):
            # letzter Abschnitt, dessen Wortgruppe bis gw reicht
            ende = next(k for k, (i, j) in enumerate(zuo) if j >= gw) + 1
            if zuo[ende - 1][1] != gw:
                print(f"WARNUNG szene {nummer}: Teilung nicht genau an einer Pause ({zuo[ende-1]} vs {gw})")
            stuecke.append((sz, abschn[start:ende])); start = ende
    for k, (sz, ab) in enumerate(stuecke):
        y, neu = kuerzen(x, ab)
        tmp = f"/tmp/f{nr}_{nummer}_{k}.f32"; y.tofile(tmp)
        name = f"szene-{nummer}{'abc'[k] if len(stuecke) > 1 else ''}"
        rel = f"audio/folge-{nr}/{'boom/' if len(stuecke) > 1 else ''}{name}.mp3"
        out = f"public/{rel}"
        wav_tmp = tmp + ".wav"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", tmp, wav_tmp], check=True)
        I, _ = lufs(wav_tmp); g = -19.3 - I
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", wav_tmp, "-af", f"volume={g:.2f}dB,alimiter=limit=0.84:level=false:attack=2:release=50,aresample=44100", "-c:a", "libmp3lame", "-b:a", "160k", out], check=True)
        I2, P2 = lufs(out)
        for _ in range(2):
            if abs(I2 + 19.3) <= 0.15: break
            g += -19.3 - I2
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", wav_tmp, "-af", f"volume={g:.2f}dB,alimiter=limit=0.84:level=false:attack=2:release=50,aresample=44100", "-c:a", "libmp3lame", "-b:a", "160k", out], check=True)
            I2, P2 = lufs(out)
        dauer = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", out], capture_output=True, text=True).stdout)
        sz["audio"] = rel; sz["dauer"] = round(dauer + 0.15, 2)
        sz["woerter"] = wortzeiten(sz["sprechtext"].split(), neu)
        print(f"{name}: {dauer:.2f}s, {len(ab)} Abschnitte, LUFS {I2} TP {P2}")

json.dump(folge, open(json_pfad, "w"), ensure_ascii=False, indent=2)
print("gesamt", round(sum(s["dauer"] for s in folge["szenen"]), 1), "s")
