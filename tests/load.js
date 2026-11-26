/* Loads the browser modules into a Node sandbox so the logic can be tested without a browser. */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ORDER = [
  'js/data/options.js', 'js/data/effects.js', 'js/data/tools.js', 'js/data/stages.js', 'js/data/supporting.js',
  'js/core/plan.js', 'js/core/prompts.js', 'js/core/state.js'
];

module.exports = function loadAV() {
  const root = path.join(__dirname, '..');
  const sandbox = {};
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  ORDER.forEach(function (f) {
    vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), sandbox, { filename: f });
  });
  return { AV: sandbox.AV, order: ORDER };
};
