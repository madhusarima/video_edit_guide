/* Writes Telugu subtitle files (SRT + WebVTT) from the shared timing data. Usage: node make_subs.js outDir */
const D = require('./src/data.js'), fs = require('fs'), path = require('path');
const out = process.argv[2] || 'deliverables';
const cues = [];
D.scenes.forEach(s => s.cues.forEach(c => cues.push({ a: s.audioAt + c[0], b: s.audioAt + c[1], t: c[2] })));
cues.forEach((c, i) => { const n = cues[i + 1]; if (n && n.a - c.b < .45) c.b = n.a - .02; c.b += .12; });
const f = (t, sep) => { const ms = Math.round(t * 1000), h = Math.floor(ms / 3.6e6), m = Math.floor(ms % 3.6e6 / 6e4), s = Math.floor(ms % 6e4 / 1000), x = ms % 1000; return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}${sep}${String(x).padStart(3, '0')}`; };
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'abhyasa-home-voice-telugu.srt'), cues.map((c, i) => `${i + 1}\n${f(c.a, ',')} --> ${f(c.b, ',')}\n${c.t}\n`).join('\n'), 'utf8');
fs.writeFileSync(path.join(out, 'abhyasa-home-voice-telugu.vtt'), 'WEBVTT\n\n' + cues.map((c, i) => `${i + 1}\n${f(c.a, '.')} --> ${f(c.b, '.')}\n${c.t}\n`).join('\n'), 'utf8');
console.log('cues', cues.length, 'total', D.total.toFixed(2));
