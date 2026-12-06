const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { execFileSync } = require('node:child_process');
const { relative } = require('node:path');
const { deferred, ROOT, transformSync } = require('../../../../../../scripts/spec-harness.ts');

const filename = __filename.replace('.wave18.spec.ts', '.tsx');
const revision = process.env.WAVE18_BASE;
const source = revision
  ? execFileSync('git', ['show', `${revision}:${relative(ROOT, filename)}`], { cwd: ROOT, encoding: 'utf8' })
  : readFileSync(filename, 'utf8');
const code = transformSync(source, { filename }).code.replace(/\bimport\(/g, 'loadChunk(');
const tick = () => new Promise(resolve => setImmediate(resolve));

function load(modules, globals = {}) {
  const exports: { default?: ReturnType<typeof Function> } = {};
  new Function('require', 'exports', ...Object.keys(globals), code)(
    name => modules[name] ?? {}, exports, ...Object.values(globals),
  );
  return exports.default;
}

const { Window } = require('happy-dom');
const browser = new Window();
let effects = [];
let currentPreview;
const chunks = [];
const Viewer = load({
  react: { useEffect: fn => effects.push(fn), useState: start => [start === true ? false : '<p>markdown</p>', () => {}],
    useRef: () => ({ current: currentPreview }) },
  'react/jsx-runtime': require('react/jsx-runtime'),
  'styled-components': { div: () => 'div', pre: () => 'pre' },
  '../constant/enum': { PREVIEW_TYPE: { CODE: 1, MARKDOWN: 2, TXT: 3 } },
}, {
  loadChunk(name) {
    assert.equal(name, 'mermaid');
    const chunk = deferred();
    chunks.push(chunk);
    return chunk.promise;
  },
});
function preview() {
  const root = browser.document.createElement('div');
  const diagram = browser.document.createElement('div');
  diagram.className = 'md-mermaid';
  diagram.textContent = 'graph LR; A-->B';
  root.append(diagram);
  currentPreview = root;
  effects = [];
  Viewer({ type: 2 });
  return { diagram, unmount: effects[1]() };
}
async function main() {
  try {
    const first = preview();
    const removed = preview();
    assert.equal(chunks.length, 1);
    removed.unmount();
    chunks[0].reject(Error('mermaid chunk failed'));
    await tick();
    assert.equal(first.diagram.getAttribute('data-processed'), '1');
    assert.equal(first.diagram.textContent, 'graph LR; A-->B');
    first.unmount();
    const retry = preview();
    assert.equal(chunks.length, 2);
    const calls = [];
    chunks[1].resolve({ default: {
      initialize: options => calls.push(['initialize', options.startOnLoad]),
      render: (_id, text) => { calls.push(['render', text]); return Promise.resolve({ svg: '<svg></svg>' }); },
    } });
    await tick();
    assert.deepEqual(calls, [['initialize', false], ['render', 'graph LR; A-->B']]);
    assert.equal(removed.diagram.hasAttribute('data-processed'), false);
    assert.ok(retry.diagram.querySelector('svg'));
    retry.unmount();
  } finally {
    await browser.happyDOM.close();
  }
}

main().then(
  () => console.log('Wave 18 regression passed'),
  error => { console.error(error); process.exitCode = 1; },
);
