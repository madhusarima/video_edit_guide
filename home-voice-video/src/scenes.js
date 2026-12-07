/* Scene builder + deterministic renderer: render(t) draws the whole video at time t (seconds). */
const S = DATA.scenes, TOTAL = DATA.total;
const $ = id => document.getElementById(id);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const E = {
  lin: x => x, out: x => 1 - Math.pow(1 - x, 3), io: x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2,
  back: x => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); },
  bounce: x => { const n = 7.5625, d = 2.75; if (x < 1 / d) return n * x * x; if (x < 2 / d) return n * (x -= 1.5 / d) * x + .75; if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + .9375; return n * (x -= 2.625 / d) * x + .984375; }
};
const R = (t, a, b, e = E.out) => e(clamp((t - a) / (b - a)));
const lerp = (a, b, p) => a + (b - a) * p;
const cache = {}; const el = id => cache[id] || (cache[id] = $(id));
function put(e, o = {}) {
  if (typeof e === 'string') e = el(e);
  const { x = 0, y = 0, s = 1, sx, sy, r = 0, o: op = 1 } = o;
  e.style.transform = `translate(${x}px,${y}px) rotate(${r}deg) scale(${sx ?? s},${sy ?? s})`;
  e.style.opacity = op;
}
const rot = (id, r) => { el(id).style.transform = `rotate(${r}deg)`; };
const show = (e, on) => { (typeof e === 'string' ? el(e) : e).style.display = on ? '' : 'none'; };
const sstart = i => S[i].start, send = i => S[i].start + S[i].len;
const sin = Math.sin;

/* ------------------------------------------------------------------ build SVG layers */
function bunting(y0) {
  const cols = [C.coral, C.amber, C.sky, C.leaf, C.purple, C.pink];
  let s = `<path d="M60,${y0} Q540,${y0 + 70} 1020,${y0}" fill="none" ${st(4)}/>`;
  for (let i = 0; i < 12; i++) { const x = 100 + i * 80, y = y0 + 38 * (1 - Math.pow((x - 540) / 480, 2)) + 4; s += `<path d="M${x - 24},${y} L${x + 24},${y} L${x},${y + 54}Z" fill="${cols[i % 6]}" ${st(3)}/>`; }
  return s;
}
function tag(x, y, w, text, c) { return `<g transform="translate(${x},${y})"><rect width="${w}" height="92" rx="30" fill="${c}" ${st(5)}/><text x="${w / 2}" y="68" text-anchor="middle" font-family="Baloo Tammudu 2" font-weight="800" font-size="60" fill="#fff" stroke="${INK}" stroke-width="2" paint-order="stroke">${text}</text></g>`; }
function bubble(id, x, y, inner) { return `<g transform="translate(${x},${y})"><g id="${id}"><circle cx="-40" cy="96" r="8" fill="#fff" ${st(3)}/><circle cx="-24" cy="72" r="13" fill="#fff" ${st(3)}/><ellipse cx="0" cy="0" rx="92" ry="70" fill="#fff" ${st(5)}/><g transform="scale(.58)">${inner}</g></g></g>`; }

function buildScene1() {
  const cls = `<g id="s1class">
    <rect x="40" y="440" width="1000" height="700" fill="#FFE9B8"/><rect x="40" y="1140" width="1000" height="300" fill="#e3b680"/><line x1="40" y1="1140" x2="1040" y2="1140" ${st(6)}/>
    ${[1190, 1250, 1320, 1390].map(yy => `<line x1="40" y1="${yy}" x2="1040" y2="${yy}" stroke="#c9975f" stroke-width="3" opacity=".6"/>`).join('')}
    ${bunting(472)}
    ${windowSVG(240, 700, 230, 270)}
    ${blackboard(700, 770, 520, 290)}
    <g transform="translate(900,560)"><circle r="44" fill="#fff" ${st(5)}/><line x1="0" y1="0" x2="0" y2="-26" ${st(5)}/><line x1="0" y1="0" x2="18" y2="8" ${st(5)}/></g>
    ${person('c1', { sit: true, u: .95, top: C.sky, hair: 'pony', skin: SK.b, mouth: 'smile', at: [330, 1325] })}
    ${desk(330, 1215, 360)}
    <rect x="296" y="1192" width="86" height="14" rx="3" fill="#fff" ${st(3)}/>
    ${person('c2', { sit: true, u: .95, top: C.leaf, hair: 'short', skin: SK.a, at: [650, 1325] })}
    ${desk(650, 1215, 360)}
    <rect x="610" y="1192" width="86" height="14" rx="3" fill="#ffe08a" ${st(3)}/>
    ${person('t1', { u: 1.18, dress: true, dressC: '#2f8f6f', saree: true, pallu: C.amber, top: '#2f8f6f', hair: 'bun', bindi: true, flower: true, skin: SK.b, at: [940, 1380] })}
    ${tag(70, 600 - 90 + 0, 330, 'పాఠశాలలో', C.teal).replace('translate(70,510)', 'translate(70,1345)')}
  </g>`;
  const home = `<g id="s1home">
    <rect x="40" y="440" width="1000" height="700" fill="#FFD9C2"/><rect x="40" y="1140" width="1000" height="300" fill="#c99a6b"/><line x1="40" y1="1140" x2="1040" y2="1140" ${st(6)}/>
    ${windowSVG(850, 690, 220, 260, true)}
    <g transform="translate(300,650)"><rect x="-95" y="-72" width="190" height="144" rx="10" fill="#fff" ${st(5)}/><rect x="-78" y="-56" width="156" height="112" rx="6" fill="#bfe9f7"/>${heart(C.coral, 1.4).replace('<g ', '<g transform="translate(0,8)" ')}</g>
    ${sofa(740, 1215, 560)}
    ${person('m1', { sit: true, u: 1.12, top: C.purple, hair: 'bun', bindi: true, flower: true, skin: SK.b, mouth: 'open', at: [650, 1245] })}
    ${person('g1', { sit: true, u: 1.05, top: '#e9d3a1', hair: 'bun', hairC: '#e8e8e8', skin: SK.c, glasses: true, bindi: true, at: [830, 1245] })}
    <rect x="476" y="1128" width="530" height="96" rx="30" fill="#f2a79d" ${st(5)}/>
    ${rug(390, 1345, 640, 120)}
    ${person('c3', { cross: true, u: .95, top: C.sky, hair: 'pony', skin: SK.b, mouth: 'open', at: [380, 1355] })}
    <g transform="translate(380,1330) rotate(-6)"><rect x="-86" y="-8" width="172" height="86" rx="8" fill="#fff" ${st(4)}/><path d="M-60,40 q20,-34 40,0 t40,0 t40,0" fill="none" stroke="${C.coral}" stroke-width="6" stroke-linecap="round"/><g transform="translate(-30,8)">${star(C.amber, .45)}</g></g>
    <g transform="translate(520,1385)"><rect width="70" height="22" rx="4" fill="${C.sky}" ${st(3)}/><rect x="6" y="-8" width="10" height="12" fill="${C.coral}"/><rect x="26" y="-8" width="10" height="12" fill="${C.leaf}"/><rect x="46" y="-8" width="10" height="12" fill="${C.amber}"/></g>
    ${bubble('b1', 380, 960, ICONS.craft())}${bubble('b2', 380, 960, ICONS.games())}${bubble('b3', 380, 960, `<g transform="scale(2.4)">${heart(C.coral, 1)}</g>`)}
    <g transform="translate(700,1000)"><g id="mb"><path d="M-70,-60 Q-70,-100 -20,-100 L40,-100 Q90,-100 90,-60 Q90,-20 40,-20 L0,-20 L-26,10 L-22,-20 Q-70,-20 -70,-60Z" fill="#fff" ${st(4)}/><circle cx="-24" cy="-60" r="7" fill="${INK}"/><circle cx="8" cy="-60" r="7" fill="${INK}"/><circle cx="40" cy="-60" r="7" fill="${INK}"/></g></g>
    ${tag(70, 1316, 340, 'ఇంటి దగ్గర', C.coral).replace('translate(70,1316)', 'translate(70,470)')}
  </g>`;
  $('L1').innerHTML = `<g clip-path="url(#panel)">${cls}${home}</g><rect x="40" y="440" width="1000" height="1000" rx="44" fill="none" ${st(9)}/>`;
}

function buildScene2() {
  const cx = 540, gy = 980, cols = [C.coral, C.amber, '#ffe45e', C.leaf, C.sky, '#6a7be0', C.purple];
  const arcs = cols.map((c, i) => { const r = 235 - i * 17; return `<path id="rb${i}" d="M${cx - r},${gy} A${r},${r} 0 0 1 ${cx + r},${gy}" fill="none" stroke="${c}" stroke-width="17" stroke-linecap="butt"/>`; }).join('');
  $('L2').innerHTML = `
    <rect x="0" y="0" width="1080" height="1500" fill="url(#gsky)"/>
    <g id="s2sun">${sun(880, 290, 62)}</g>${cloud(200, 280, 1.1)}${cloud(640, 420, .8)}
    <ellipse cx="540" cy="1050" rx="760" ry="130" fill="#9bd48d" ${st(5)}/>
    ${tree(60, 1010, .75)}${tree(1030, 1010, .8, '#8fd07a')}
    ${arcs}
    ${school(250, gy + 10, 1)}${house(830, gy + 10, 1)}
    <g id="env"><g><rect x="-44" y="-30" width="88" height="60" rx="8" fill="#fff" ${st(5)}/><path d="M-44,-26 L0,6 L44,-26" fill="none" ${st(4)}/>${heart(C.coral, .55).replace('<g ', '<g transform="translate(0,16)" ')}</g></g>
    ${[0, 1, 2, 3, 4, 5].map(i => `<g id="h2_${i}">${heart([C.coral, C.pink, C.purple][i % 3], .8)}</g>`).join('')}`;
  rb = cols.map((_, i) => { const p = $('rb' + i); const L = p.getTotalLength(); p.style.strokeDasharray = L; return L; });
}
let rb = [];

function buildScene6() {
  $('L6').innerHTML = `
    ${[0, 1, 2].map(i => `<circle id="wv${i}" cx="0" cy="0" r="60" fill="none" stroke="${C.coral}" stroke-width="12"/>`).join('')}
    <g id="s6fam">${person('p6m', { u: 1.15, top: C.purple, hair: 'bun', bindi: true, flower: true, dress: true, dressC: '#7a52c9', saree: true, pallu: C.pink, skin: SK.b, mouth: 'open', at: [790, 1450] })}
    ${person('p6c', { u: .9, top: C.sky, hair: 'pony', skin: SK.b, mouth: 'open', at: [955, 1450] })}</g>
    ${[0, 1, 2].map(i => `<g id="note${i}"><path d="M0,0 L0,-46 L26,-52 L26,-8" fill="none" ${st(6)}/><ellipse cx="-8" cy="2" rx="13" ry="10" fill="${[C.amber, C.sky, C.pink][i]}" ${st(4)}/><ellipse cx="18" cy="-6" rx="13" ry="10" fill="${[C.amber, C.sky, C.pink][i]}" ${st(4)}/></g>`).join('')}`;
}

function buildScene7() {
  let g = '';
  ICON_LIST.forEach(([k, lab, c], i) => {
    const col = i % 3, row = Math.floor(i / 3), x = 70 + col * 320 + 150, y = 400 + row * 250 + 115;
    g += `<g transform="translate(${x},${y})"><g id="ic${i}"><rect x="-150" y="-115" width="300" height="230" rx="32" fill="#fff" ${st(5)}/><rect x="-150" y="-115" width="300" height="230" rx="32" fill="${c}" opacity=".18"/><g transform="translate(0,-18) scale(.9)">${ICONS[k]()}</g><text x="0" y="84" text-anchor="middle" font-family="Baloo Tammudu 2" font-weight="800" font-size="${lab.length > 9 ? 36 : 44}" fill="${INK}">${lab}</text></g></g>`;
  });
  $('L7').innerHTML = g;
}

function buildScene9() {
  const office = `<g id="s9off">
    <rect x="40" y="440" width="1000" height="700" fill="#dff1ea"/><rect x="40" y="1140" width="1000" height="300" fill="#d3b58e"/><line x1="40" y1="1140" x2="1040" y2="1140" ${st(6)}/>
    ${windowSVG(210, 690, 220, 250)}
    <g transform="translate(900,700)"><rect x="-80" y="-130" width="160" height="260" rx="8" fill="#d9a066" ${st(5)}/>${[-85, -20, 45].map((yy, i) => `<line x1="-80" y1="${yy + 20}" x2="80" y2="${yy + 20}" ${st(4)}/>${[-60, -34, -8, 18, 44].map((bx, j) => `<rect x="${bx}" y="${yy - 20 + (j % 2) * 6}" width="20" height="${40 - (j % 2) * 6}" rx="3" fill="${[C.coral, C.sky, C.leaf, C.amber, C.purple][(i + j) % 5]}" ${st(3)}/>`).join('')}`).join('')}</g>
    ${person('t2', { sit: true, u: 1.15, top: '#2f8f6f', hair: 'bun', bindi: true, flower: true, skin: SK.b, mouth: 'smile', at: [340, 1260] })}
    ${desk(540, 1225, 760)}
    <g transform="translate(700,1060)"><rect x="-190" y="-135" width="380" height="270" rx="22" fill="#2b2b38" ${st(6)}/><rect x="-170" y="-115" width="340" height="230" rx="10" fill="#fdfdfb"/><rect x="-170" y="-115" width="340" height="40" rx="10" fill="${C.teal}"/><text x="-150" y="-86" font-family="Hind Guntur" font-weight="700" font-size="26" fill="#fff">తల్లిదండ్రుల పరిశీలనలు</text>
      ${[0, 1, 2, 3].map(i => `<g transform="translate(${-155 + (i % 2) * 165},${-58 + Math.floor(i / 2) * 84})"><g id="mc${i}"><rect width="150" height="72" rx="12" fill="${[C.sky, C.leaf, C.amber, C.pink][i]}" opacity=".35" ${st(3)}/><rect x="14" y="16" width="100" height="9" rx="4" fill="${INK}" opacity=".5"/><rect x="14" y="36" width="70" height="9" rx="4" fill="${INK}" opacity=".35"/><g transform="translate(124,50)">${heart(C.coral, .42)}</g></g></g>`).join('')}
      <rect x="-30" y="135" width="60" height="40" fill="#2b2b38"/><rect x="-80" y="168" width="160" height="14" rx="7" fill="#2b2b38"/></g>
    ${[0, 1, 2, 3, 4].map(i => `<g id="fc${i}"><rect x="-44" y="-30" width="88" height="60" rx="10" fill="${[C.sky, C.leaf, C.amber, C.pink, C.purple][i]}" ${st(4)}/><rect x="-26" y="-12" width="52" height="8" rx="4" fill="#fff"/><rect x="-26" y="6" width="34" height="8" rx="4" fill="#fff" opacity=".8"/></g>`).join('')}
  </g>`;
  const talk = `<g id="s9talk">
    <rect x="40" y="440" width="1000" height="700" fill="#FFF0CF"/><rect x="40" y="1140" width="1000" height="300" fill="#e3b680"/><line x1="40" y1="1140" x2="1040" y2="1140" ${st(6)}/>
    ${windowSVG(540, 690, 260, 250)}${rug(540, 1350, 800, 120)}
    ${person('m9', { sit: true, u: 1.12, top: C.purple, hair: 'bun', bindi: true, flower: true, skin: SK.b, mouth: 'open', at: [270, 1275] })}
    ${person('t9', { sit: true, u: 1.15, top: '#2f8f6f', hair: 'bun', bindi: true, flower: true, skin: SK.b, mouth: 'open', at: [690, 1275] })}
    <g transform="translate(480,1215)"><rect x="-120" y="-10" width="240" height="24" rx="8" fill="#d9a066" ${st(4)}/><rect x="-100" y="14" width="18" height="110" fill="#b97a44" ${st(4)}/><rect x="82" y="14" width="18" height="110" fill="#b97a44" ${st(4)}/><rect x="-60" y="-34" width="38" height="26" rx="6" fill="#fff" ${st(3)}/><rect x="20" y="-34" width="38" height="26" rx="6" fill="#fff" ${st(3)}/></g>
    <rect x="186" y="1196" width="168" height="92" rx="26" fill="#ee9a8f" ${st(4)}/><rect x="604" y="1196" width="168" height="92" rx="26" fill="#ee9a8f" ${st(4)}/>
    ${person('k9', { u: .92, top: C.sky, hair: 'pony', skin: SK.b, mouth: 'open', at: [910, 1390] })}
    <g transform="translate(470,900)"><g id="tb1"><ellipse rx="96" ry="64" fill="#fff" ${st(5)}/><g transform="translate(0,6)">${heart(C.coral, 1.3)}</g></g></g>
    <g transform="translate(850,1000)"><g id="tb2"><ellipse rx="70" ry="52" fill="#fff" ${st(5)}/><g transform="translate(0,2)">${star(C.amber, 1.2)}</g></g></g>
  </g>`;
  $('L9').innerHTML = `<g clip-path="url(#panel)">${office}${talk}</g><rect x="40" y="440" width="1000" height="1000" rx="44" fill="none" ${st(9)}/>`;
}

function buildScene10() {
  const cols = [C.coral, C.amber, '#ffe45e', C.leaf, C.sky, '#6a7be0', C.purple];
  const arcs = cols.map((c, i) => `<path d="M${540 - (430 - i * 24)},1380 A${430 - i * 24},${430 - i * 24} 0 0 1 ${540 + (430 - i * 24)},1380" fill="none" stroke="${c}" stroke-width="24" opacity=".9"/>`).join('');
  $('L10').innerHTML = `<g id="s10bg"><rect width="1080" height="1920" fill="url(#gsky)"/><g id="s10sun">${sun(900, 330, 66)}</g>${cloud(190, 330, 1.2)}${arcs}
    <ellipse cx="540" cy="1440" rx="780" ry="150" fill="#9bd48d" ${st(5)}/>${tree(70, 1420, .9)}${tree(1010, 1420, .95, '#8fd07a')}
    ${person('f1', { u: 1.18, dress: true, dressC: '#2f8f6f', saree: true, pallu: C.amber, top: '#2f8f6f', hair: 'bun', bindi: true, flower: true, skin: SK.b, mouth: 'open', at: [185, 1400] })}
    ${person('f2', { u: 1.12, top: C.purple, dress: true, dressC: '#7a52c9', saree: true, pallu: C.pink, hair: 'bun', bindi: true, skin: SK.b, mouth: 'open', at: [362, 1400] })}
    ${person('f3', { u: .95, top: C.sky, hair: 'pony', skin: SK.b, mouth: 'open', at: [540, 1400] })}
    ${person('f4', { u: 1.22, top: '#3d5a99', bottom: '#4a4a5a', hair: 'short', moustache: true, glasses: true, skin: SK.c, mouth: 'open', at: [718, 1400] })}
    ${person('f5', { u: 1.22, top: '#f4f4ee', bottom: '#3b3b4f', hair: 'short', glasses: true, skin: SK.b, mouth: 'open', at: [895, 1400] })}
    ${Array.from({ length: 9 }, (_, i) => `<g id="fh${i}">${heart([C.coral, C.pink, C.purple, C.amber][i % 4], 1)}</g>`).join('')}
  </g>
  <g id="s10end"><rect width="1080" height="1920" fill="url(#gend)"/>${Array.from({ length: 7 }, (_, i) => `<g id="eh${i}">${[heart(C.pink, 1), star(C.amber, 1)][i % 2]}</g>`).join('')}</g>`;
}

function buildBG() {
  let g = `<rect width="1080" height="1920" fill="url(#gwarm)"/><rect width="1080" height="1920" fill="url(#dots)"/>`;
  for (let i = 0; i < 16; i++) {
    const k = i % 4, c = [C.coral, C.sky, C.amber, C.leaf, C.purple, C.pink][i % 6];
    const shape = k === 0 ? `<circle r="${14 + (i % 3) * 6}" fill="${c}" opacity=".35"/>` : k === 1 ? star(c, .8).replace('<g ', '<g opacity=".4" ') : k === 2 ? heart(c, .8).replace('<g ', '<g opacity=".4" ') : `<path d="M-30,0 q15,-22 30,0 t30,0" fill="none" stroke="${c}" stroke-width="8" stroke-linecap="round" opacity=".45"/>`;
    g += `<g id="bgf${i}">${shape}</g>`;
  }
  $('LBG').innerHTML = g;
}

/* ------------------------------------------------------------------ headlines */
const HL = [
  { i: 0, lines: [{ t: 'పిల్లలను మరింత బాగా', y: 118, s: 92, c: C.tealD, a: .6 }, { t: 'అర్థం చేసుకుందాం!', y: 232, s: 92, c: C.coral, a: 1.1 }] },
  { i: 1, lines: [{ t: 'ABHYASA', y: 1075, s: 118, c: C.tealD, a: 4.4 }, { t: 'HOME VOICE', y: 1185, s: 118, c: C.coral, a: 4.7 }, { t: '2026–27', y: 1318, s: 62, c: C.tealD, bg: C.amber, a: 5.1 }, { t: 'పాఠశాల – ఇంటి మధ్య అనుబంధం', y: 1405, s: 62, c: INK, a: 5.6 }] },
  { i: 2, lines: [{ t: 'WhatsApp', y: 100, s: 104, c: '#128C7E', a: .9 }, { t: 'లింక్‌పై నొక్కండి.', y: 214, s: 92, c: C.tealD, a: 1.3 }] },
  { i: 3, lines: [{ t: 'విద్యార్థి కోడ్', y: 108, s: 96, c: C.tealD, a: .8 }, { t: '+ పాస్‌వర్డ్', y: 222, s: 96, c: C.coral, a: 1.2 }] },
  { i: 4, lines: [{ t: '25 ప్రశ్నలు', y: 108, s: 100, c: C.tealD, a: .9 }, { t: '• తెలుగులోనే', y: 222, s: 92, c: C.coral, a: 1.3 }] },
  { i: 5, lines: [{ t: 'ప్రశ్నలు', y: 108, s: 100, c: C.tealD, a: .9 }, { t: 'వినే సదుపాయం', y: 222, s: 96, c: C.coral, a: 1.3 }] },
  { i: 6, lines: [{ t: '18 కార్యక్రమాలు', y: 106, s: 82, c: C.tealD, a: .8 }, { t: '0 నుంచి 5 వరకు', y: 206, s: 82, c: C.coral, a: 1.2 }, { t: 'ఈ రేటింగ్ పిల్లల ఇష్టానికి మాత్రమే!', y: 308, s: 52, c: INK, bg: C.amber, a: 6.2 }] },
  { i: 7, lines: [{ t: 'సమాధానాలు పరిశీలించండి', y: 112, s: 68, c: C.tealD, a: .8 }, { t: '→ సమర్పించండి', y: 206, s: 92, c: C.coral, a: 1.4 }] },
  { i: 8, lines: [{ t: 'ఇది పరీక్ష కాదు.', y: 108, s: 98, c: C.coral, a: .9 }, { t: 'ఇది పిల్లలను అర్థం చేసుకునే ప్రయత్నం.', y: 226, s: 70, c: C.tealD, a: 3.0 }] },
  { i: 9, endCard: true, lines: [{ t: 'ABHYASA VIDYALAYAM', y: 360, s: 88, c: '#fff', a: 5.9 }, { t: 'ABHYASA HOME VOICE 2026–27', y: 478, s: 52, c: C.amber, a: 6.25 }, { t: 'మన పిల్లలు – మన ఉమ్మడి బాధ్యత', y: 690, s: 96, c: '#fff', a: 6.7 }, { t: 'మీ వాట్సాప్‌కు పంపిన లింక్‌ను తెరిచి సమాధానాలు ఇవ్వండి.', y: 1010, s: 62, c: '#ffe9b0', a: 7.5 }] }
];
function buildHL() {
  let h = '';
  HL.forEach((g, gi) => {
    h += `<div class="hl" id="hl${gi}" style="display:none">${g.lines.map((l, li) => `<div class="ln" id="hl${gi}_${li}" style="top:${l.y}px;font-size:${l.s}px;color:${l.c};opacity:0">${l.bg ? `<span class="t" style="background:${l.bg}">${l.t}</span>` : l.t}</div>`).join('')}</div>`;
  });
  $('hls').innerHTML = h;
}

/* ------------------------------------------------------------------ phone, screens, hand */
const PH = [ // [t, x, y, scale, opacity]
  [sstart(1) + 2.6, 540, 1120, .38, 0], [sstart(1) + 3.5, 540, 745, .42, 1],
  [sstart(2), 540, 745, .42, 1], [sstart(2) + 1.0, 540, 905, 1, 1],
  [sstart(5) + 7.7, 540, 905, 1, 1], [sstart(5) + 8.7, 385, 905, .86, 1],
  [sstart(6) - .9, 385, 905, .86, 1], [sstart(6) - .05, 385, 2400, .86, 1],
  [sstart(6) + 6.1, 540, 2400, 1, 1], [sstart(6) + 7.1, 540, 905, 1, 1],
  [sstart(7) + S[7].len - 1.0, 540, 905, 1, 1], [sstart(7) + S[7].len - .1, 540, 2400, 1, 1]
];
function phoneState(t) {
  if (t <= PH[0][0]) return { x: 540, y: 1120, s: .38, o: 0 };
  for (let i = 0; i < PH.length - 1; i++) {
    const a = PH[i], b = PH[i + 1];
    if (t <= b[0]) { const p = (t - a[0]) / (b[0] - a[0]); const e = i === 0 ? E.back(clamp(p)) : E.io(clamp(p)); return { x: lerp(a[1], b[1], e), y: lerp(a[2], b[2], e), s: lerp(a[3], b[3], e), o: lerp(a[4], b[4], clamp(p * 3)) }; }
  }
  return { x: 540, y: 2400, s: 1, o: 0 };
}
const win = (t, a, b, f = .35) => Math.min(clamp((t - a) / f), clamp((b - t) / f));
// taps: [globalTime, phoneX, phoneY]
const TAPS = [
  [sstart(2) + 3.55, 270, 483],
  [sstart(3) + 1.7, 280, 264], [sstart(3) + 2.5, 280, 415], [sstart(3) + 7.2, 280, 1004],
  [sstart(4) + 4.4, 280, 574], [sstart(4) + 8.0, 280, 810], [sstart(4) + 10.45, 280, 1046],
  [sstart(5) + 6.0, 466, 314],
  [sstart(6) + 11.0, 414, 666],
  [sstart(7) + 7.6, 280, 1004]
];
function handState(t) {
  // group taps closer than 2.2s into one flight
  let best = null;
  const groups = []; let cur = [];
  TAPS.forEach(tp => { if (cur.length && tp[0] - cur[cur.length - 1][0] > 2.2) { groups.push(cur); cur = []; } cur.push(tp); });
  groups.push(cur);
  for (const g of groups) {
    const t0 = g[0][0] - .8, t1 = g[g.length - 1][0] + .7;
    if (t < t0 || t > t1) continue;
    const first = g[0], last = g[g.length - 1];
    let x, y, o = 1, press = 0;
    if (t < first[0] - .1) { const p = E.out(clamp((t - t0) / .7)); x = lerp(first[1] + 90, first[1], p); y = lerp(first[2] + 300, first[2], p); o = p; }
    else if (t > last[0] + .1) { const p = E.io(clamp((t - last[0] - .1) / .6)); x = lerp(last[1], last[1] + 90, p); y = lerp(last[2], last[2] + 300, p); o = 1 - p; }
    else {
      // between taps: glide
      let k = 0; while (k < g.length - 1 && t > g[k + 1][0] - .1) k++;
      const a = g[k], b = g[Math.min(k + 1, g.length - 1)];
      const p = a === b ? 0 : E.io(clamp((t - a[0]) / (b[0] - .1 - a[0])));
      x = lerp(a[1], b[1], p); y = lerp(a[2], b[2], p);
    }
    for (const tp of g) { const d = t - tp[0]; if (d > -.12 && d < .22) press = Math.max(press, 1 - Math.abs(d + .0) / .22); }
    return { x, y, o, press: clamp(press) };
  }
  return null;
}

function setScreens(t, ps) {
  const s2 = sstart(1), s3 = sstart(2), s4 = sstart(3), s5 = sstart(4), s6 = sstart(5), s7 = sstart(6), s8 = sstart(7);
  const vis = (id, o, extra = '') => { const e = el(id); e.style.opacity = o; e.style.display = o > .001 ? '' : 'none'; if (extra) e.style.transform = extra; };
  // splash
  const spA = Math.max(win(t, s2 + 3.2, s3 + .6), win(t, s3 + 4.0, s3 + 5.3));
  const appOpen = R(t, s3 + 3.6, s3 + 4.3, E.out);
  vis('scr_splash', spA, `scale(${lerp(.7, 1, appOpen)})`);
  el('scr_splash').style.transformOrigin = '256px 469px';
  vis('scr_wa', win(t, s3 + .3, s3 + 4.4, .3));
  vis('scr_login', win(t, s3 + 4.9, s4 + 8.3, .4));
  const qO = win(t, s4 + 7.5, s7 + .6, .5);
  vis('scr_q', qO, `translateX(${(1 - R(t, s4 + 7.5, s4 + 8.3)) * 140}px)`);
  vis('scr_rate', win(t, s7 + 6.2, s8 + .8, .4));
  vis('scr_review', win(t, s8 + .35, s8 + S[7].len + 1, .4), `translateX(${(1 - R(t, s8 + .35, s8 + 1)) * 120}px)`);

  // wa message pop
  const m = R(t, s3 + 1.2, s3 + 1.8, E.back);
  put('wa_msg', { s: m, o: clamp(m * 2), y: (1 - m) * 40 });
  el('wa_link').style.background = (t > s3 + 3.5 && t < s3 + 4.0) ? '#cfe3fb' : '#eaf4ff';

  // login
  const lt4 = t - s4;
  const dropO = lt4 > 1.8 && lt4 < 2.75 ? R(t, s4 + 1.8, s4 + 2.0) : 0;
  put('lg_drop', { y: (1 - dropO) * -14, o: dropO });
  el('lg_601').style.background = (lt4 > 2.2 && lt4 < 2.75) ? '#d9efe9' : 'transparent';
  const picked = lt4 > 2.6;
  el('lg_val').textContent = picked ? '601' : 'ఎంచుకోండి'; el('lg_val').style.color = picked ? '#0b4f4a' : '#7a8a88';
  el('lg_sel').style.borderColor = (lt4 > 1.6 && lt4 < 2.8) ? '#0F766E' : '#cfdad8';
  const nd = clamp(Math.floor((lt4 - 3.3) / .16) + 1, 0, 8);
  el('lg_dots').textContent = '•'.repeat(nd); el('lg_pw').style.borderColor = (nd > 0 && nd < 9 && lt4 < 5.1) ? '#0F766E' : '#cfdad8';
  const nm = R(t, s4 + 5.2, s4 + 5.8, E.back);
  put('lg_name', { s: nm, o: clamp(nm * 2), y: (1 - nm) * 20 });
  const pressBtn = (lt4 > 7.1 && lt4 < 7.4) ? .96 : 1; put('lg_btn', { s: pressBtn });

  // question
  const lt5 = t - s5, lt6 = t - s6;
  const A = t < s5 + 10.5, SK_ = t >= s5 + 10.5 && t < s6 + .4, B = t >= s6 + .4;
  let bodyX = 0, skelO = 0, bodyO = 1;
  if (t >= s5 + 10.5 && t < s5 + 11.1) { const p = R(t, s5 + 10.5, s5 + 11.1, E.io); bodyX = -560 * p; skelO = 1; el('q_skel').style.transform = `translateX(${(1 - p) * 560}px)`; }
  else if (SK_ || (t >= s5 + 11.1 && t < s6 + .4)) { bodyX = -560; skelO = 1; el('q_skel').style.transform = 'translateX(0)'; }
  else if (t >= s6 + .4 && t < s6 + 1.0) { const p = R(t, s6 + .4, s6 + 1.0, E.io); bodyX = 560 * (1 - p); skelO = 1; el('q_skel').style.transform = `translateX(${-p * 560}px)`; }
  el('q_skel').style.opacity = skelO; el('q_body').style.transform = `translateX(${bodyX}px)`;
  const cardPop = R(t, s5 + .3, s5 + .9, E.back);
  put('q_card', { s: t < s5 + 10 ? cardPop : 1, o: t < s5 + .3 ? 0 : 1 });
  const prog = t >= s5 + 10.7 ? R(t, s5 + 10.7, s5 + 11.3) : 0;
  el('q_fill').style.width = lerp(56, 75, prog) + 'px'; el('q_prog').textContent = prog > .5 ? 'ప్రశ్న 4 / 25' : 'ప్రశ్న 3 / 25';
  const chk = [t > s5 + 4.45 && A, false, t > s5 + 8.05 && A, false];
  chk.forEach((on, i) => {
    const e = el('op' + i); const p = on ? R(t, i === 0 ? s5 + 4.45 : s5 + 8.05, (i === 0 ? s5 + 4.45 : s5 + 8.05) + .35, E.back) : 0;
    e.style.borderColor = on ? '#0F766E' : '#cfdad8'; e.style.background = on ? '#e3f5f1' : '#fff';
    e.firstElementChild.style.background = on ? '#0F766E' : '#fff'; e.firstElementChild.style.borderColor = on ? '#0F766E' : '#8aa3a0';
    e.firstElementChild.firstElementChild.style.opacity = on ? 1 : 0;
    e.style.transform = `scale(${on ? 1 + .04 * Math.sin(p * Math.PI) : 1})`;
  });
  const pressNext = (lt5 > 10.35 && lt5 < 10.65) ? .96 : 1; put('q_next', { s: pressNext });
  const spk = lt6 > 6.0 ? 1 : 0; const spkPulse = spk ? 1 + .12 * sin((lt6 - 6.0) * 9) : 1;
  put('q_spk', { s: spkPulse }); el('q_spk').style.background = spk ? '#bfeae3' : '#e1f3f0';

  // rating
  const lt7 = t - s7;
  const sweep = lt7 > 8.9 && lt7 < 10.5 ? Math.floor((lt7 - 8.9) / .25) : -1;
  for (let i = 0; i < 6; i++) {
    const e = el('rc' + i); const sel = lt7 >= 11.0 && i === 4; const hi = i === sweep;
    e.style.background = sel ? '#0F766E' : hi ? '#FBBF24' : '#eef5f4'; e.style.color = sel ? '#fff' : '#3b4a49'; e.style.borderColor = sel ? '#0b4f4a' : hi ? '#d99a00' : '#b9cfcb';
    e.style.transform = `scale(${sel ? 1 + .15 * Math.max(0, 1 - (lt7 - 11) * 4) + .08 : hi ? 1.14 : 1})`;
  }

  // review
  const lt8 = t - s8;
  put('rv0', { s: R(t, s8 + .8, s8 + 1.3, E.back), o: lt8 > .8 ? 1 : 0 }); put('rv1', { s: R(t, s8 + 1.3, s8 + 1.8, E.back), o: lt8 > 1.3 ? 1 : 0 });
  const wl = [[4.2, 5.2, 400], [5.4, 6.4, 340], [6.5, 7.3, 220]];
  wl.forEach(([a, b, w], i) => { el('rl' + i).style.width = (R(t, s8 + a, s8 + b, E.lin) * w) + 'px'; });
  el('rv_ta').style.borderColor = (lt8 > 3.9 && lt8 < 7.5) ? '#0F766E' : '#cfdad8';
  put('rv_btn', { s: (lt8 > 7.5 && lt8 < 7.8) ? .96 : 1 });
  el('rv_ok').style.opacity = R(t, s8 + 7.95, s8 + 8.35, E.out); el('rv_ok').style.display = lt8 > 7.9 ? '' : 'none';
  el('rv_ok').firstElementChild.style.transform = `scale(${R(t, s8 + 8.0, s8 + 8.6, E.back)})`;
}

/* ------------------------------------------------------------------ scene motion */
function scene1(lt) {
  const sl = R(lt, 4.3, 5.2, E.io);
  el('s1class').style.transform = `translateX(${-1080 * sl}px)`; el('s1home').style.transform = `translateX(${1080 * (1 - sl)}px)`;
  const cam = 1 + .02 * (lt / 11.8); el('s1class').style.transformOrigin = '540px 940px';
  // classroom
  rot('c1_aR', 6 * sin(lt * 9)); rot('c1_h', 3 * sin(lt * 1.3)); put('c1_b', { y: 2 * sin(lt * 2.4) }); put('c2_b', { y: 2 * sin(lt * 2.2 + 1) }); rot('c2_h', -2 * sin(lt * 1.1));
  rot('c2_aL', 4 + 3 * sin(lt * 3));
  rot('t1_aL', 158 + 7 * sin(lt * 2.4)); rot('t1_aR', -6 + 3 * sin(lt * 2)); rot('t1_h', 4 * sin(lt * 1.5)); put('t1_b', { y: 2 * sin(lt * 2.2) });
  // home
  rot('c3_aR', 8 + 12 * sin(lt * 8)); rot('c3_h', 4 * sin(lt * 1.2)); put('c3_b', { y: 2 * sin(lt * 2.3) });
  rot('m1_h', 5 * sin(lt * 1.9)); rot('g1_h', -5 * sin(lt * 1.9 + 1)); rot('m1_aL', 10 + 18 * Math.max(0, sin(lt * 2.4))); put('m1_b', { y: 2 * sin(lt * 2) }); put('g1_b', { y: 2 * sin(lt * 2.1 + 1) });
  const bs = [[6.2, 7.9], [8.0, 9.6], [9.7, 12]];
  bs.forEach(([a, b], i) => { const p = R(lt, a, a + .45, E.back), q = 1 - R(lt, b - .25, b, E.lin); put('b' + (i + 1), { s: p * (i === 2 ? 1 : 1), o: Math.min(p, q) > 0 ? Math.min(clamp(p * 2), q) : 0 }); });
  put('mb', { s: 1 + .05 * sin(lt * 4), o: R(lt, 6.3, 6.6) * (1 - R(lt, 11.0, 11.4)) });
}
function scene2(lt) {
  rb.forEach((L, i) => { const p = R(lt, .8 + i * .12, 2.4 + i * .1, E.io); el('rb' + i).style.strokeDashoffset = L * (1 - p); });
  rot('sunrays', lt * 20);
  // envelope along the arch
  const p = R(lt, 1.6, 4.6, E.io); const th = Math.PI * (1 - p), r = 190;
  put('env', { x: 540 + r * Math.cos(th), y: 980 - r * Math.sin(th), r: -20 + 40 * p, o: R(lt, 1.4, 1.8) * (1 - R(lt, 4.6, 5.0)) });
  for (let i = 0; i < 6; i++) { const a = 3.4 + i * .35; const q = clamp((lt - a) / 1.6); put('h2_' + i, { x: 300 + i * 90 + 20 * sin(lt * 2 + i), y: 800 - q * 300 - (i % 2) * 40, s: .9 + .3 * sin(q * 3.14), o: sin(q * 3.14) * .95 }); }
}
function scene6(lt, ps) {
  // speaker position follows phone
  const spx = ps.x + (466 - 280) * ps.s, spy = ps.y + (314 - 560) * ps.s;
  for (let i = 0; i < 3; i++) {
    const q = ((lt - 6.2 - i * .55) % 1.65 + 1.65) % 1.65 / 1.65; const on = lt > 6.2 + i * .55;
    put('wv' + i, { x: spx, y: spy, s: .4 + q * 3.2, o: on ? (1 - q) * .8 : 0 });
    el('wv' + i).style.strokeWidth = 12 / (.4 + q * 3.2);
  }
  for (let i = 0; i < 3; i++) { const q = ((lt - 6.4 - i * .8) % 2.4 + 2.4) % 2.4 / 2.4; put('note' + i, { x: spx + 40 + i * 20 + 30 * sin(q * 6 + i), y: spy - 30 - q * 260, r: 10 * sin(q * 5), o: lt > 6.4 ? sin(q * 3.14) : 0 }); }
  const fam = R(lt, 8.0, 8.9, E.out);
  put('s6fam', { x: (1 - fam) * 420, o: fam });
  rot('p6m_aL', 150 + 6 * sin(lt * 3)); rot('p6c_aL', 135 + 5 * sin(lt * 3.2)); rot('p6m_h', 4 * sin(lt * 2)); rot('p6c_h', -4 * sin(lt * 2.4));
  put('p6m_b', { y: 2 * sin(lt * 2.4) }); put('p6c_b', { y: 3 * sin(lt * 2.8) });
}
function scene7(lt) {
  const out = R(lt, 6.3, 7.0, E.io);
  ICON_LIST.forEach((_, i) => {
    const at = i < 5 ? [.45, 1.3, 1.95, 2.8, 3.6][i] : 4.4 + (i - 5) * .3;
    const p = R(lt, at, at + .5, E.back);
    put('ic' + i, { s: p * (1 - .12 * out), o: clamp(p * 2.5) * (1 - out), r: (1 - p) * -12 + 1.5 * sin(lt * 2.6 + i) });
  });
}
function scene9(lt) {
  const sl = R(lt, 7.2, 8.1, E.io);
  el('s9off').style.transform = `translateX(${-1080 * sl}px)`; el('s9talk').style.transform = `translateX(${1080 * (1 - sl)}px)`;
  // flying cards -> monitor slots
  const tx = [[545, 982], [710, 982], [545, 1066], [710, 1066]];
  for (let i = 0; i < 5; i++) {
    const a = .9 + i * .9, p = R(lt, a, a + .9, E.io); const dest = tx[Math.min(i, 3)];
    const x = lerp(120, dest[0], p), y = lerp(1000, dest[1], p) - 120 * sin(p * Math.PI);
    put('fc' + i, { x, y, s: lerp(1, .8, p), r: (1 - p) * -20, o: p >= 1 ? 0 : clamp(p * 6) });
  }
  for (let i = 0; i < 4; i++) { const p = R(lt, .9 + i * .9 + .8, .9 + i * .9 + 1.2, E.back); put('mc' + i, { s: p, o: p > 0 ? 1 : 0 }); }
  rot('t2_aR', -8 + 6 * sin(lt * 3)); rot('t2_h', 3 * sin(lt * 1.2)); put('t2_b', { y: 2 * sin(lt * 2.2) });
  // talk
  rot('m9_h', 4 * sin(lt * 2.1)); rot('t9_h', -4 * sin(lt * 2.1 + 1)); rot('m9_aL', 10 + 14 * Math.max(0, sin(lt * 2.5))); rot('t9_aR', -10 - 14 * Math.max(0, sin(lt * 2.5 + 1.5)));
  rot('k9_aR', -150 + 18 * sin(lt * 5)); put('k9_b', { y: 3 * Math.abs(sin(lt * 3)) * -1 }); rot('k9_h', 5 * sin(lt * 2));
    const b1 = R(lt, 9.0, 9.5, E.back), b2 = R(lt, 10.4, 10.9, E.back);
  
  el('tb1').style.transform = `scale(${b1 * (1 + .04 * sin(lt * 4))})`; el('tb2').style.transform = `scale(${b2 * (1 + .05 * sin(lt * 4 + 1))})`;
}
function scene10(lt) {
  const ids = ['f1', 'f2', 'f3', 'f4', 'f5'];
  ids.forEach((id, i) => {
    const p = R(lt, .2 + i * .22, .9 + i * .22, E.bounce);
    put(id + '_p', { y: (1 - p) * 600 * -1 * -1, s: 1 });
    const hop = Math.max(0, sin(lt * 4 + i)) * -8;
    el(id + '_p').style.transform = `translateY(${(1 - p) * 700 + hop}px)`;
    rot(id + '_aL', 150 + 20 * sin(lt * 4 + i)); rot(id + '_aR', -150 - 20 * sin(lt * 4 + i + 1)); rot(id + '_h', 4 * sin(lt * 2 + i));
  });
  for (let i = 0; i < 9; i++) { const q = ((lt - 1.2 - i * .45) % 3.5 + 3.5) % 3.5 / 3.5; const on = lt > 1.2 + i * .45 - 3.5 * 0 ; put('fh' + i, { x: 140 + i * 100 + 25 * sin(q * 6 + i), y: 1050 - q * 650, s: .9 + .4 * sin(q * 3.14), o: lt > 1.0 ? sin(q * 3.14) : 0 }); }
  const endP = R(lt, 5.4, 6.1, E.io);
  el('s10end').style.opacity = endP; el('s10end').style.display = endP > 0 ? '' : 'none';
  for (let i = 0; i < 7; i++) { const q = ((lt - 5.8 - i * .5) % 4 + 4) % 4 / 4; put('eh' + i, { x: 90 + i * 150 + 20 * sin(q * 5 + i), y: 1850 - q * 1750, s: .8 + .3 * sin(q * 3.1), o: endP * sin(q * 3.14) * .5 }); }
}
function bgMotion(t) {
  for (let i = 0; i < 16; i++) {
    const x0 = (i * 173) % 1080, sp = 18 + (i % 5) * 7;
    const y = 2000 - ((t * sp + i * 311) % 2200);
    put('bgf' + i, { x: x0 + 40 * sin(t * .6 + i), y, r: 20 * sin(t * .8 + i) });
  }
}

/* ------------------------------------------------------------------ subtitles */
const CUES = [];
S.forEach((s, si) => s.cues.forEach((c, ci) => CUES.push({ a: s.audioAt + c[0], b: s.audioAt + c[1], t: c[2], si })));
CUES.forEach((c, i) => { const n = CUES[i + 1]; if (n && n.a - c.b < .45) c.b = n.a - .02; c.b += .12; });
function subtitle(t) {
  const c = CUES.find(c => t >= c.a - .05 && t <= c.b);
  const e = $('sub');
  if (!c) { e.style.opacity = 0; return; }
  if (e.dataset.k !== c.t) { e.textContent = c.t; e.dataset.k = c.t; }
  e.style.opacity = Math.min(clamp((t - (c.a - .05)) / .1), clamp((c.b - t) / .1));
}

/* ------------------------------------------------------------------ main render */
function alphaOf(i, t) {
  const a = i === 0 ? 1 : clamp((t - (sstart(i) - .25)) / .5), b = i === S.length - 1 ? 1 : clamp((send(i) + .25 - t) / .5);
  return Math.min(a, b);
}
function render(t) {
  const sceneOf = i => t >= sstart(i) - .3 && t <= send(i) + .3;
  // layers
  const L = { 1: 0, 2: 1, 6: 5, 7: 6, 9: 8, 10: 9 };
  Object.entries(L).forEach(([k, i]) => { const a = alphaOf(i, t); const g = $('L' + k); g.style.opacity = a; g.style.display = (a > .001 && sceneOf(i)) ? '' : 'none'; });
  const bgA = Math.min(clamp((t - (sstart(2) - .25)) / .5), clamp((send(7) + .25 - t) / .5));
  $('LBG').style.opacity = bgA; $('LBG').style.display = bgA > .001 ? '' : 'none'; if (bgA > 0) bgMotion(t);
  // scenes
  if (sceneOf(0)) scene1(t - sstart(0));
  if (sceneOf(1)) scene2(t - sstart(1));
  const ps = phoneState(t);
  if (sceneOf(5)) scene6(t - sstart(5), ps);
  if (sceneOf(6)) scene7(t - sstart(6));
  if (sceneOf(8)) scene9(t - sstart(8));
  if (sceneOf(9)) scene10(t - sstart(9));
  // phone
  const ph = $('phone'); ph.style.opacity = ps.o; ph.style.display = ps.o > .001 ? '' : 'none';
  const float = 5 * sin(t * 1.7);
  ph.style.transform = `translate(${ps.x - 540}px,${ps.y - 905 + (ps.y < 1000 ? float : 0)}px) scale(${ps.s})`;
  if (ps.o > .001) setScreens(t, ps);
  // hand + ripple
  const h = handState(t), hd = $('hand'), rp = $('ripple');
  if (h) { hd.style.opacity = h.o; hd.style.transform = `translate(${h.x}px,${h.y}px) rotate(-16deg) scale(${1 - .06 * h.press})`; } else hd.style.opacity = 0;
  rp.style.opacity = 0;
  for (const tp of TAPS) { const d = t - tp[0]; if (d > 0 && d < .55) { const p = d / .55; rp.style.opacity = (1 - p) * .9; rp.style.transform = `translate(${tp[1]}px,${tp[2]}px) scale(${.3 + p})`; } }
  // headlines
  HL.forEach((g, gi) => {
    const a = alphaOf(g.i, t); const box = $('hl' + gi); const on = a > .001 && sceneOf(g.i); box.style.display = on ? '' : 'none';
    if (!on) return;
    g.lines.forEach((l, li) => { const p = R(t, sstart(g.i) + l.a, sstart(g.i) + l.a + .55, E.back); const e = $(`hl${gi}_${li}`); e.style.opacity = clamp(p * 2.2) * a; e.style.transform = `translateY(${(1 - p) * 30}px) scale(${.9 + .1 * p})`; });
  });
  $('brand').style.opacity = t > sstart(9) + 5.4 ? 0 : .75;
  subtitle(t);
}

/* ------------------------------------------------------------------ init */
function init() {
  buildBG(); buildScene1(); buildScene2(); buildScene6(); buildScene7(); buildScene9(); buildScene10(); buildHL();
  $('handg').innerHTML = hand(SK.b);
  $('rt_ig').innerHTML = `<g transform="scale(.72)">${ICONS.dance()}</g>`;
  const r = $('rt_ic'); r.style.left = '240px'; r.style.top = '150px'; r.style.position = 'absolute';
  window.ready = true;
}
window.render = render; window.TOTAL = TOTAL;
document.fonts.ready.then(() => Promise.all([document.fonts.load('800 60px "Baloo Tammudu 2"', 'అ A'), document.fonts.load('600 60px "Hind Guntur"', 'అ A'), document.fonts.load('700 60px "Hind Guntur"', 'అ A')])).then(init);
