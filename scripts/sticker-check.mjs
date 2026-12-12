// Prüft vor dem Rendern alle Slam-/Stempel-Sticker: rendert je ein Standbild pro Sticker nach out/sticker-check/.
// Aufruf: node scripts/sticker-check.mjs 21 22 (Folgennummern). Bilder ansehen, erst dann rendern.
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
import fs from 'fs';
import path from 'path';
const R=process.cwd();
fs.mkdirSync('out/sticker-check',{recursive:true});
const serveUrl = await bundle({entryPoint: path.join(R,'src/index.ts')});
const browserExecutable='/opt/pw-browsers/chromium_headless_shell';
const norm=(w)=>w.toLowerCase().replace(/[^a-zäöüß0-9]/g,'');
const wortStart=(s,suche)=>{const ziel=suche.split(/\s+/).map(norm).filter(Boolean);const w=s.woerter.map(x=>norm(x.wort));for(let i=0;i+ziel.length<=w.length;i++){if(ziel.every((z,j)=>w[i+j].startsWith(z)))return s.woerter[i].start;}return null;};

for (const n of process.argv.slice(2)) {
  const f=JSON.parse(fs.readFileSync(`${R}/src/folgen/folge-${n}-boom.json`,'utf8'));
  const comp=await selectComposition({serveUrl,id:`Folge-${n}-boom`,browserExecutable});
  let start=0;
  for (let i=0;i<f.szenen.length;i++){
    const s=f.szenen[i];
    for (const e of s.effekte||[]) {
      if (e.art!=='slam'&&e.art!=='stempel') continue;
      const t0=wortStart(s,e.wort||e.text); if(t0===null){console.log('KEIN WORT',n,e.text);continue;}
      for (const dt of (e.art==='slam'?[0.2,0.6]:[0.5])) {
        const frame=Math.min(comp.durationInFrames-1,Math.round((start+t0+dt)*30));
        const out=`out/sticker-check/${n}-${i}-${e.art}-${dt}-${e.text.replace(/[^A-Za-z0-9ÄÖÜ]/g,'')}.png`;
        await renderStill({composition:comp,serveUrl,frame,output:out,browserExecutable,imageFormat:'png'});
      }
    }
    start+=s.dauer;
  }
  console.log('fertig',n);
}
