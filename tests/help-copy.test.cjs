const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { fixture } = require('./runtime-harness.cjs');
const root = path.resolve(__dirname, '..');
const removed = [
  "ヘルプを開いている間は背景ページをスクロールせず、ヘルプ内をスクロールできます。",
  "While Help is open, scroll within Help; the background page stays in place."
];
for (const file of ["src/index.template.html", "same-spot-diff.html"]) {
  test(`${file}: user help omits implementation commentary`, () => {
    const html = fs.readFileSync(path.join(root, file), 'utf8');
    for (const text of removed) assert.ok(!html.includes(text), `Remove implementation copy from ${file}`);
  });
}

for (const language of ['ja', 'en']) {
  test(`${language}: Help names the visible comparison actions and explains offline use without a build path`, () => {
    const { nodes } = fixture({ language });
    const text = key => nodes.find(node => node.dataset.i18n === key).textContent;
    const steps = nodes.filter(node => node.dataset.i18n?.startsWith('helpStep')).map(node => node.textContent).join(' ');
    for (const key of ['runCompare', 'manualStart', 'viewDiffTitle', 'viewOverlayTitle', 'viewSliderTitle', 'viewBlinkTitle', 'previousRegion', 'nextRegion']) {
      const label = text(key);
      assert.ok(label && steps.includes(label), `Missing action in Help: ${key}`);
    }
    assert.match(text('helpOffline'), /HTML/);
    assert.doesNotMatch(text('helpOffline'), /dist\/index\.html/);
  });
}
