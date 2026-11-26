#!/usr/bin/env node
/* Checks every official link in js/data/*.js. Run it on a computer with normal internet access:  node scripts/check-links.js
   Prints OK / REDIRECT / FAIL per URL. Some sites block scripts (403); open those by hand. */
const { AV } = require('../tests/load')();
const urls = new Set([AV.effectsReference.url]);
AV.tools.forEach((t) => { (t.links || []).forEach((l) => urls.add(l.url)); (t.alternatives || []).forEach((a) => a.url && urls.add(a.url)); });
(async () => {
  let bad = 0;
  for (const u of urls) {
    try {
      const r = await fetch(u, { redirect: 'follow', headers: { 'user-agent': 'Mozilla/5.0 (link-check)' }, signal: AbortSignal.timeout(20000) });
      const ok = r.status < 400;
      if (!ok) bad++;
      console.log((ok ? 'OK       ' : 'FAIL     ') + r.status + ' ' + u + (r.url !== u ? '  ->  ' + r.url : ''));
    } catch (e) { bad++; console.log('FAIL     ERR ' + u + ' (' + (e.cause && e.cause.code || e.message) + ')'); }
  }
  console.log('\n' + (urls.size - bad) + ' of ' + urls.size + ' links reachable from this computer.');
})();
