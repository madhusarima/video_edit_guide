/* Hand-crafted SVG art: people, props, icons. Everything is plain strings so scenes stay editable. */
const INK = '#4a3426';
const C = { cream: '#FFF6E5', teal: '#0F766E', tealD: '#0b4f4a', amber: '#FBBF24', coral: '#F26B5B', sky: '#5BB8E8', leaf: '#6CC070', purple: '#8E6BD8', pink: '#F7A1B8', brown: '#8a5a3b', wall: '#FFE9B8', white: '#fffdf7' };
const SK = { a: '#F4C7A1', b: '#DBA277', c: '#BC7C54' };
const st = (w = 4) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;

/* ---------- people ---------- */
function person(id, o = {}) {
  const skin = o.skin || SK.b, top = o.top || C.coral, bottom = o.bottom || '#3d5a99', hairC = o.hairC || '#2b1d17';
  const u = o.u || 1;
  const sit = !!o.sit, cross = !!o.cross, dress = !!o.dress, saree = !!o.saree;
  const dy = cross ? 64 : 0;
  let legs = '';
  if (!sit && !cross) {
    if (dress) legs = `<path d="M-50,-108 L-66,-16 L66,-16 L50,-108Z" fill="${o.dressC || bottom}" ${st()}/><ellipse cx="-24" cy="-8" rx="24" ry="11" fill="#3b3b4f"/><ellipse cx="24" cy="-8" rx="24" ry="11" fill="#3b3b4f"/>`;
    else legs = `<rect x="-34" y="-110" width="28" height="98" rx="12" fill="${bottom}" ${st()}/><rect x="6" y="-110" width="28" height="98" rx="12" fill="${bottom}" ${st()}/><ellipse cx="-22" cy="-8" rx="25" ry="12" fill="#3b3b4f" ${st(3)}/><ellipse cx="22" cy="-8" rx="25" ry="12" fill="#3b3b4f" ${st(3)}/>`;
  }
  if (cross) legs = `<ellipse cx="0" cy="-20" rx="84" ry="26" fill="${bottom}" ${st()}/><circle cx="-70" cy="-16" r="17" fill="${skin}" ${st(3)}/><circle cx="70" cy="-16" r="17" fill="${skin}" ${st(3)}/>`;
  const arm = (side) => {
    const sx = side * 46;
    return `<g transform="translate(${sx},-198)"><g id="${id}_a${side < 0 ? 'L' : 'R'}"><line x1="0" y1="0" x2="0" y2="76" stroke="${INK}" stroke-width="32" stroke-linecap="round"/><line x1="0" y1="0" x2="0" y2="76" stroke="${top}" stroke-width="25" stroke-linecap="round"/><circle cx="0" cy="84" r="16" fill="${skin}" ${st(3)}/></g></g>`;
  };
  const sareeExtra = saree ? `<path d="M-48,-205 L30,-214 L52,-110 L36,-96 Z" fill="${o.pallu || C.amber}" opacity=".95" ${st(3)}/>` : '';
  const hairBack = o.hair === 'bob' ? `<path d="M-56,-4 Q-64,-66 0,-66 Q64,-66 56,-4 L60,40 Q50,48 38,40 L38,0 L-38,0 L-38,40 Q-50,48 -60,40Z" fill="${hairC}" ${st()}/>` : '';
  const hairFront = {
    short: `<path d="M-52,-6 Q-58,-62 0,-62 Q58,-62 52,-6 Q40,-34 0,-36 Q-40,-34 -52,-6Z" fill="${hairC}" ${st()}/>`,
    bob: `<path d="M-52,-6 Q-58,-62 0,-62 Q58,-62 52,-6 Q34,-38 0,-30 Q-34,-38 -52,-6Z" fill="${hairC}" ${st()}/>`,
    pony: `<path d="M-52,-6 Q-58,-62 0,-62 Q58,-62 52,-6 Q40,-34 0,-36 Q-40,-34 -52,-6Z" fill="${hairC}" ${st()}/><circle cx="60" cy="-34" r="20" fill="${hairC}" ${st()}/><path d="M60,-18 Q92,10 66,46 Q72,10 56,-14Z" fill="${hairC}" ${st()}/><circle cx="54" cy="-42" r="7" fill="${C.pink}"/>`,
    bun: `<circle cx="0" cy="-70" r="23" fill="${hairC}" ${st()}/><path d="M-52,-6 Q-58,-62 0,-62 Q58,-62 52,-6 Q38,-36 0,-38 Q-38,-36 -52,-6Z" fill="${hairC}" ${st()}/>`,
    none: ''
  }[o.hair || 'short'];
  const flower = o.flower ? `<g transform="translate(-34,-52)"><circle r="9" fill="#fff" ${st(2)}/><circle r="4" fill="${C.amber}"/></g>` : '';
  const glasses = o.glasses ? `<circle cx="-18" cy="-2" r="15" fill="none" ${st(3)}/><circle cx="18" cy="-2" r="15" fill="none" ${st(3)}/><line x1="-3" y1="-2" x2="3" y2="-2" ${st(3)}/>` : '';
  const bindi = o.bindi ? `<circle cx="0" cy="-22" r="4" fill="#d6283a"/>` : '';
  const mouth = o.mouth === 'open' ? `<path d="M-14,16 Q0,40 14,16Z" fill="#8e2d3a" ${st(3)}/>` : `<path d="M-15,17 Q0,33 15,17" fill="none" ${st(4)}/>`;
  const beard = o.moustache ? `<path d="M-20,12 Q0,2 20,12 Q0,20 -20,12Z" fill="${hairC}"/>` : '';
  const body = `
    ${sareeExtra ? '' : ''}
    <path d="M-50,-100 Q-56,-212 -30,-216 L30,-216 Q56,-212 50,-100 Z" fill="${top}" ${st()}/>
    ${sareeExtra}
    <rect x="-11" y="-236" width="22" height="26" rx="8" fill="${skin}" ${st(3)}/>
    ${arm(-1)}${arm(1)}
    <g transform="translate(0,-262)"><g id="${id}_h">
      ${hairBack}
      <circle cx="-50" cy="2" r="10" fill="${skin}" ${st(3)}/><circle cx="50" cy="2" r="10" fill="${skin}" ${st(3)}/>
      <circle r="50" fill="${skin}" ${st()}/>
      ${hairFront}${flower}${bindi}
      <circle cx="-18" cy="-2" r="5.5" fill="${INK}"/><circle cx="18" cy="-2" r="5.5" fill="${INK}"/>
      <circle cx="-16.5" cy="-4" r="1.8" fill="#fff"/><circle cx="19.5" cy="-4" r="1.8" fill="#fff"/>
      ${glasses}
      <circle cx="-32" cy="14" r="8" fill="${C.pink}" opacity=".55"/><circle cx="32" cy="14" r="8" fill="${C.pink}" opacity=".55"/>
      ${beard}${mouth}
    </g></g>`;
  return `<g transform="${o.at ? `translate(${o.at[0]},${o.at[1]})` : ''}${o.flip ? ' scale(-1,1)' : ''}"><g id="${id}_p"><g transform="scale(${u})">
    ${(!sit && !cross) ? '<ellipse cx="0" cy="3" rx="64" ry="10" fill="rgba(70,40,20,.14)"/>' : ''}
    ${legs}
    <g transform="translate(0,${dy})"><g id="${id}_b">${body}</g></g>
  </g></g></g>`;
}

/* ---------- props ---------- */
const sun = (x, y, r = 60) => `<g transform="translate(${x},${y})"><g id="sunrays">${Array.from({ length: 12 }, (_, i) => `<line x1="0" y1="${-r - 12}" x2="0" y2="${-r - 34}" transform="rotate(${i * 30})" stroke="${C.amber}" stroke-width="9" stroke-linecap="round"/>`).join('')}</g><circle r="${r}" fill="${C.amber}" ${st()}/><circle cx="-18" cy="-6" r="5" fill="${INK}"/><circle cx="18" cy="-6" r="5" fill="${INK}"/><path d="M-16,14 Q0,28 16,14" fill="none" ${st(4)}/></g>`;
const cloud = (x, y, s = 1, c = '#fff') => `<g transform="translate(${x},${y}) scale(${s})"><path d="M-80,20 Q-110,20 -100,-6 Q-96,-32 -64,-26 Q-52,-62 -14,-52 Q20,-78 48,-44 Q92,-48 96,-6 Q112,20 80,20Z" fill="${c}" ${st(4)}/></g>`;
const heart = (c = C.coral, s = 1) => `<g transform="scale(${s})"><path d="M0,26 C-46,-8 -34,-46 -12,-40 C-4,-38 0,-30 0,-30 C0,-30 4,-38 12,-40 C34,-46 46,-8 0,26Z" fill="${c}" ${st(3)}/></g>`;
const star = (c = C.amber, s = 1) => `<g transform="scale(${s})"><path d="M0,-30 L9,-10 L31,-8 L14,7 L19,29 L0,18 L-19,29 L-14,7 L-31,-8 L-9,-10Z" fill="${c}" ${st(3)}/></g>`;

function school(x, y, s = 1) {
  return `<g transform="translate(${x},${y}) scale(${s})">
    <rect x="-150" y="-170" width="300" height="170" rx="10" fill="#f6a96a" ${st(5)}/>
    <path d="M-170,-170 L0,-250 L170,-170Z" fill="${C.coral}" ${st(5)}/>
    <rect x="-24" y="-98" width="48" height="98" rx="8" fill="${C.tealD}" ${st(4)}/>
    ${[-110, -64, 64, 110].map(wx => `<rect x="${wx - 17}" y="-140" width="34" height="46" rx="6" fill="#bfe9f7" ${st(4)}/>`).join('')}
    <circle cx="0" cy="-196" r="20" fill="#fff" ${st(4)}/><path d="M-6,-206 L10,-196 L-6,-186Z" fill="${C.teal}"/>
    <line x1="120" y1="-170" x2="120" y2="-300" ${st(5)}/><g id="flag"><path d="M120,-300 L180,-284 L120,-266Z" fill="${C.amber}" ${st(4)}/></g>
    <rect x="-190" y="0" width="380" height="14" rx="7" fill="${C.leaf}" ${st(4)}/></g>`;
}
function house(x, y, s = 1) {
  return `<g transform="translate(${x},${y}) scale(${s})">
    <rect x="-120" y="-140" width="240" height="140" rx="10" fill="#bfe3c4" ${st(5)}/>
    <path d="M-148,-140 L0,-240 L148,-140Z" fill="${C.purple}" ${st(5)}/>
    <rect x="-24" y="-92" width="48" height="92" rx="24" fill="${C.brown}" ${st(4)}/>
    <rect x="-98" y="-118" width="46" height="46" rx="6" fill="#fff3c4" ${st(4)}/><rect x="52" y="-118" width="46" height="46" rx="6" fill="#fff3c4" ${st(4)}/>
    <g transform="translate(75,-250)"><rect x="-16" y="0" width="32" height="50" fill="#d98c6a" ${st(4)}/></g>
    ${heart(C.coral, .9).replace('<g ', '<g transform="translate(0,-188)" ')}
    <rect x="-170" y="0" width="340" height="14" rx="7" fill="${C.leaf}" ${st(4)}/></g>`;
}
function tree(x, y, s = 1, c = '#79c36f') { return `<g transform="translate(${x},${y}) scale(${s})"><rect x="-14" y="-110" width="28" height="110" rx="8" fill="${C.brown}" ${st(4)}/><circle cx="0" cy="-150" r="70" fill="${c}" ${st(4)}/><circle cx="-48" cy="-110" r="44" fill="${c}" ${st(4)}/><circle cx="48" cy="-110" r="44" fill="${c}" ${st(4)}/></g>`; }

function desk(x, y, w = 360) {
  return `<g transform="translate(${x},${y})"><rect x="${-w / 2}" y="-10" width="${w}" height="26" rx="8" fill="#d9a066" ${st(4)}/><rect x="${-w / 2 + 20}" y="16" width="20" height="120" fill="#b97a44" ${st(4)}/><rect x="${w / 2 - 40}" y="16" width="20" height="120" fill="#b97a44" ${st(4)}/><rect x="${-w / 2 + 40}" y="30" width="${w - 80}" height="70" rx="6" fill="#c98f55" ${st(4)}/></g>`;
}
function blackboard(x, y, w = 520, h = 300) {
  return `<g transform="translate(${x},${y})"><rect x="${-w / 2 - 16}" y="${-h / 2 - 16}" width="${w + 32}" height="${h + 32}" rx="14" fill="#b97a44" ${st(5)}/><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="8" fill="#2f5d50" ${st(4)}/>
  <text x="${-w / 2 + 40}" y="-30" font-family="Baloo Tammudu 2" font-weight="800" font-size="96" fill="#fff" opacity=".92">అ ఆ ఇ</text>
  <text x="${-w / 2 + 40}" y="90" font-family="Baloo Tammudu 2" font-weight="800" font-size="84" fill="${C.amber}">1 + 2 = 3</text>
  <rect x="${-w / 2}" y="${h / 2 + 14}" width="${w}" height="14" rx="6" fill="#b97a44" ${st(3)}/></g>`;
}
function windowSVG(x, y, w, h, night = false) {
  return `<g transform="translate(${x},${y})"><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="10" fill="${night ? '#6b84d4' : '#bfe9f7'}" ${st(5)}/><line x1="0" y1="${-h / 2}" x2="0" y2="${h / 2}" ${st(5)}/><line x1="${-w / 2}" y1="0" x2="${w / 2}" y2="0" ${st(5)}/>${night ? `<g transform="translate(-30,-40)">${star('#fff3b0', .6)}</g><circle cx="34" cy="-30" r="20" fill="#fff3b0"/>` : cloud(-24, -34, .35)}</g>`;
}
function sofa(x, y, w = 560) {
  return `<g transform="translate(${x},${y})"><rect x="${-w / 2}" y="-150" width="${w}" height="150" rx="40" fill="#e9857a" ${st(5)}/><rect x="${-w / 2 + 14}" y="-96" width="${w - 28}" height="90" rx="28" fill="#f2a79d" ${st(4)}/><rect x="${-w / 2 - 22}" y="-104" width="54" height="114" rx="26" fill="#e9857a" ${st(5)}/><rect x="${w / 2 - 32}" y="-104" width="54" height="114" rx="26" fill="#e9857a" ${st(5)}/></g>`;
}
function rug(x, y, w = 560, h = 90) { return `<g transform="translate(${x},${y})"><ellipse rx="${w / 2}" ry="${h / 2}" fill="#7fc4d8" ${st(4)}/><ellipse rx="${w / 2 - 36}" ry="${h / 2 - 16}" fill="none" stroke="#fff" stroke-width="5" stroke-dasharray="14 12"/></g>`; }

/* the animated finger: fingertip is the origin (0,0) */
function hand(skin = SK.b) {
  return `<g>
    <rect x="-62" y="236" width="140" height="120" rx="22" fill="${C.coral}" ${st(5)}/>
    <path d="M-40,110 Q-74,120 -70,176 Q-66,238 -30,244 L50,244 Q86,230 84,168 Q82,106 44,100Z" fill="${skin}" ${st(5)}/>
    <rect x="-22" y="0" width="44" height="150" rx="22" fill="${skin}" ${st(5)}/>
    <ellipse cx="46" cy="118" rx="21" ry="26" fill="${skin}" ${st(4)}/><ellipse cx="52" cy="160" rx="20" ry="24" fill="${skin}" ${st(4)}/><ellipse cx="50" cy="198" rx="18" ry="22" fill="${skin}" ${st(4)}/>
    <ellipse cx="-54" cy="170" rx="18" ry="34" transform="rotate(25 -54 170)" fill="${skin}" ${st(4)}/>
    <rect x="-12" y="4" width="24" height="26" rx="11" fill="#fff" opacity=".45"/></g>`;
}

/* ---------- 12 activity icons (centre 0,0, fits ~170x150) ---------- */
const ICONS = {
  games: () => `<circle r="56" fill="${C.coral}" ${st(5)}/><path d="M-50,-26 Q0,-6 50,-26 M-50,26 Q0,6 50,26 M0,-56 Q-22,0 0,56" fill="none" stroke="#fff" stroke-width="6"/><circle cx="62" cy="-48" r="9" fill="${C.amber}" ${st(3)}/>`,
  dance: () => `<g transform="translate(0,64) scale(.78)">${person('ic_dance', { dress: true, dressC: C.purple, top: C.pink, hair: 'pony', skin: SK.b })}</g><g transform="translate(0,0)"><path d="M-68,-52 q16,-28 34,0 M40,-46 q16,-24 30,2" fill="none" stroke="${C.amber}" stroke-width="7" stroke-linecap="round"/></g>`,
  music: () => `<path d="M-30,-56 L56,-76 L56,32" fill="none" ${st(8)}/><path d="M-30,-56 L-30,44" fill="none" ${st(8)}/><ellipse cx="-50" cy="46" rx="26" ry="19" fill="${C.sky}" ${st(5)}/><ellipse cx="36" cy="34" rx="26" ry="19" fill="${C.leaf}" ${st(5)}/><path d="M-30,-56 L56,-76 L56,-56 L-30,-36Z" fill="${C.amber}" ${st(5)}/>`,
  story: () => `<path d="M0,-40 Q-44,-60 -84,-40 L-84,50 Q-44,30 0,50Z" fill="#fff" ${st(5)}/><path d="M0,-40 Q44,-60 84,-40 L84,50 Q44,30 0,50Z" fill="#ffe8a8" ${st(5)}/><g transform="translate(0,-64)">${star(C.coral, .9)}</g><path d="M-58,-14 L-20,-8 M-58,8 L-20,14 M20,-8 L58,-14 M20,14 L58,8" ${st(4)}/>`,
  craft: () => `<path d="M0,-62 L16,-22 L58,-20 L26,8 L36,50 L0,26 L-36,50 L-26,8 L-58,-20 L-16,-22Z" fill="${C.pink}" ${st(5)}/><g transform="translate(46,40) rotate(-30)"><ellipse cx="-12" cy="22" rx="11" ry="17" fill="none" ${st(5)}/><ellipse cx="12" cy="22" rx="11" ry="17" fill="none" ${st(5)}/><path d="M-6,8 L-20,-44 M6,8 L20,-44" ${st(6)}/></g>`,
  library: () => `<rect x="-76" y="-62" width="152" height="124" rx="8" fill="#d9a066" ${st(5)}/><line x1="-76" y1="0" x2="76" y2="0" ${st(5)}/>${[[-62, C.coral], [-38, C.sky], [-14, C.leaf], [10, C.amber]].map(([bx, c]) => `<rect x="${bx}" y="-52" width="20" height="46" rx="3" fill="${c}" ${st(3)}/>`).join('')}${[[-62, C.purple], [-38, C.amber], [-14, C.coral], [14, C.sky]].map(([bx, c]) => `<rect x="${bx}" y="10" width="20" height="46" rx="3" fill="${c}" ${st(3)}/>`).join('')}`,
  trip: () => `<rect x="-80" y="-40" width="160" height="70" rx="16" fill="${C.amber}" ${st(5)}/>${[-56, -20, 16, 52].map(wx => `<rect x="${wx - 12}" y="-30" width="24" height="24" rx="4" fill="#bfe9f7" ${st(3)}/>`).join('')}<circle cx="-46" cy="32" r="17" fill="#3b3b4f" ${st(4)}/><circle cx="46" cy="32" r="17" fill="#3b3b4f" ${st(4)}/><path d="M-80,-40 L-60,-62 L60,-62 L80,-40" fill="none" ${st(5)}/>`,
  srujan: () => `<path d="M-80,40 A80,80 0 0 1 80,40Z" fill="${C.amber}" ${st(5)}/>${Array.from({ length: 7 }, (_, i) => `<line x1="0" y1="-8" x2="0" y2="-34" transform="rotate(${-90 + i * 30} 0 40) translate(0,-30)" stroke="${C.coral}" stroke-width="7" stroke-linecap="round"/>`).join('')}<rect x="-94" y="40" width="188" height="12" rx="6" fill="${C.teal}" ${st(4)}/><g transform="translate(46,-40)">${star(C.coral, .7)}</g>`,
  santha: () => `<path d="M-84,-30 L84,-30 L70,-66 L-70,-66Z" fill="${C.coral}" ${st(5)}/>${[-58, -20, 18, 56].map((sx, i) => `<path d="M${sx - 19},-30 q19,22 38,0" fill="${i % 2 ? '#fff' : C.amber}" ${st(4)}/>`).join('')}<rect x="-76" y="-8" width="152" height="64" rx="8" fill="#d9a066" ${st(5)}/><circle cx="-40" cy="-10" r="17" fill="#e04b3a" ${st(4)}/><circle cx="0" cy="-10" r="17" fill="${C.leaf}" ${st(4)}/><circle cx="40" cy="-10" r="17" fill="${C.amber}" ${st(4)}/>`,
  quiz: () => `<path d="M-76,-60 L76,-60 Q88,-60 88,-48 L88,24 Q88,36 76,36 L20,36 L-14,66 L-10,36 L-76,36 Q-88,36 -88,24 L-88,-48 Q-88,-60 -76,-60Z" fill="${C.sky}" ${st(5)}/><text x="0" y="14" text-anchor="middle" font-family="Baloo Tammudu 2" font-weight="800" font-size="96" fill="#fff" stroke="${INK}" stroke-width="3">?</text>`,
  kolatam: () => `<g transform="rotate(-40)"><rect x="-8" y="-82" width="16" height="164" rx="8" fill="${C.amber}" ${st(5)}/><rect x="-8" y="-40" width="16" height="22" fill="${C.coral}"/></g><g transform="rotate(40)"><rect x="-8" y="-82" width="16" height="164" rx="8" fill="${C.leaf}" ${st(5)}/><rect x="-8" y="18" width="16" height="22" fill="${C.purple}"/></g><circle r="13" fill="#fff" ${st(4)}/>`,
  celebrate: () => `${[[-50, C.coral, -6], [0, C.sky, -22], [50, C.amber, -6]].map(([bx, c, by]) => `<ellipse cx="${bx}" cy="${by - 8}" rx="30" ry="38" fill="${c}" ${st(5)}/><path d="M${bx},${by + 30} Q${bx + 10},${by + 60} ${bx},${by + 78}" fill="none" ${st(3)}/>`).join('')}<g transform="translate(-64,-60)">${star('#fff3b0', .5)}</g><g transform="translate(66,-54)">${star(C.pink, .5)}</g>`
};
const ICON_LIST = [
  ['games', 'ఆటలు', C.coral], ['dance', 'డాన్స్', C.purple], ['music', 'సంగీతం', C.sky], ['craft', 'క్రాఫ్ట్', C.pink],
  ['library', 'లైబ్రరీ', C.amber], ['story', 'కథలు', C.leaf], ['trip', 'క్షేత్ర పర్యటన', C.amber], ['srujan', 'సృజనోదయం', C.coral],
  ['santha', 'సంత', C.leaf], ['quiz', 'క్విజ్', C.sky], ['kolatam', 'కోలాటం', C.purple], ['celebrate', 'వేడుకలు', C.pink]
];
