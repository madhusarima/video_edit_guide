'use strict';
const assert = require('assert');
const C = require('./core.js');

const e = (text, weight = 1, hidden = false) => ({ text, weight, hidden });

// slices: hidden and zero-weight entries are skipped, spans sum to 2π
let s = C.buildSlices([e('a'), e('b', 3), e('c', 1, true), e('d', 0)]);
assert.strictEqual(s.length, 2);
assert(Math.abs(s[1].end - C.TAU) < 1e-9);
assert(Math.abs((s[1].end - s[1].start) / C.TAU - 0.75) < 1e-9);

// winner at rotation: pointer at angle 0 sees wheel angle -rotation
s = C.buildSlices([e('a'), e('b'), e('c'), e('d')]);
assert.strictEqual(C.winnerAtRotation(s, 0), 0);
assert.strictEqual(C.winnerAtRotation(s, -C.TAU * 0.3), 1);
assert.strictEqual(C.winnerAtRotation(s, -C.TAU * 0.99), 3);
assert.strictEqual(C.winnerAtRotation(s, C.TAU * 7 - C.TAU * 0.3), 1);

// fairness: 40k weighted spins land within 3% of expected share
s = C.buildSlices([e('a'), e('b', 3)]);
const N = 40000, n = [0, 0];
for (let i = 0; i < N; i++) n[C.winnerAtRotation(s, C.randomSpinDistance(10))]++;
assert(Math.abs(n[1] / N - 0.75) < 0.03, 'weighted share ' + n[1] / N);

// shuffle keeps the same items; sort is numeric-aware
const arr = [e('b'), e('a'), e('10'), e('9')];
assert.deepStrictEqual(C.shuffle(arr).map(x => x.text).sort(), arr.map(x => x.text).sort());
assert.deepStrictEqual(C.sortEntries(arr).map(x => x.text), ['9', '10', 'a', 'b']);

// share round trip with non-ASCII (Telugu) text
const payload = { wheels: [{ name: 'తెలుగు', entries: [e('రాము'), e('సీత')] }] };
assert.deepStrictEqual(C.decodeShare(C.encodeShare(payload)), payload);

assert.deepStrictEqual(C.parseLines(' a \n\n b\r\n'), ['a', 'b']);
assert.strictEqual(C.textColorFor('#FFFFFF'), '#111');
assert.strictEqual(C.textColorFor('#000000'), '#fff');
console.log('wheel core: all tests passed');
