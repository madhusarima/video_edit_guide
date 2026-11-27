/* Pure logic for the spinner wheel (no DOM). Works in browsers and in Node (tests). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.WheelCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var TAU = Math.PI * 2;
  var DEFAULT_COLORS = ['#3369E8', '#D50F25', '#EEB211', '#009925'];

  function cryptoObj() {
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) return crypto;
    return require('crypto').webcrypto;
  }

  /** Uniform float in [0,1) from the OS-backed generator (53 bits). */
  function secureRandom() {
    var a = new Uint32Array(2);
    cryptoObj().getRandomValues(a);
    return ((a[0] >>> 5) * 67108864 + (a[1] >>> 6)) / 9007199254740992;
  }
  function secureInt(n) { return Math.floor(secureRandom() * n); }

  function parseLines(text) {
    return String(text || '').split(/\r?\n/).map(function (s) { return s.trim(); })
      .filter(function (s) { return s.length > 0; });
  }

  /** Visible entries with start/end angles, sized by weight. */
  function buildSlices(entries) {
    var vis = entries.filter(function (e) { return !e.hidden && Number(e.weight) > 0; });
    var total = vis.reduce(function (s, e) { return s + Number(e.weight); }, 0);
    var a = 0;
    return vis.map(function (e) {
      var span = (Number(e.weight) / total) * TAU;
      var s = { entry: e, start: a, end: a + span };
      a += span;
      return s;
    });
  }

  /** Index of the slice that contains wheel-space angle `angle`. */
  function sliceAt(slices, angle) {
    var x = ((angle % TAU) + TAU) % TAU;
    var lo = 0, hi = slices.length - 1;
    while (lo < hi) {
      var mid = (lo + hi) >> 1;
      if (slices[mid].end <= x) lo = mid + 1; else hi = mid;
    }
    return lo;
  }

  /** The pointer sits at canvas angle 0; a wheel rotated by `rotation` shows wheel-angle -rotation there. */
  function winnerAtRotation(slices, rotation) {
    return sliceAt(slices, -rotation);
  }

  /** Total rotation for one spin: a random number of full turns plus a uniform fraction. */
  function randomSpinDistance(spinTime) {
    var turns = (2 + spinTime * 0.6) * (0.8 + 0.4 * secureRandom());
    return (Math.floor(turns) + secureRandom()) * TAU;
  }

  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = secureInt(i + 1), t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function sortEntries(arr, desc) {
    var a = arr.slice().sort(function (x, y) {
      return String(x.text).localeCompare(String(y.text), undefined, { numeric: true, sensitivity: 'base' });
    });
    return desc ? a.reverse() : a;
  }

  function textColorFor(hex) {
    var h = String(hex).replace('#', '');
    if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join('');
    var r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
    return (0.299 * r + 0.587 * g + 0.114 * b) > 150 ? '#111' : '#fff';
  }

  function encodeShare(obj) {
    var json = JSON.stringify(obj);
    var b64 = typeof btoa === 'function'
      ? btoa(unescape(encodeURIComponent(json)))
      : Buffer.from(json, 'utf8').toString('base64');
    return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function decodeShare(str) {
    var b64 = String(str).replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    var json = typeof atob === 'function'
      ? decodeURIComponent(escape(atob(b64)))
      : Buffer.from(b64, 'base64').toString('utf8');
    return JSON.parse(json);
  }

  return {
    TAU: TAU, DEFAULT_COLORS: DEFAULT_COLORS, secureRandom: secureRandom, secureInt: secureInt,
    parseLines: parseLines, buildSlices: buildSlices, sliceAt: sliceAt,
    winnerAtRotation: winnerAtRotation, randomSpinDistance: randomSpinDistance,
    shuffle: shuffle, sortEntries: sortEntries, textColorFor: textColorFor,
    encodeShare: encodeShare, decodeShare: decodeShare
  };
});
