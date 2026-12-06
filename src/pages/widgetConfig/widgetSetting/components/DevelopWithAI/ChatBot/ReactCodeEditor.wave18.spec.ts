const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { execFileSync } = require('node:child_process');
const { relative } = require('node:path');
const { deferred, ROOT, transformSync } = require('../../../../../../../scripts/spec-harness.ts');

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

let effects = [];
let nextRef = 0;
let dark = true;
const listeners = new Set<() => void>();
const requests = [];
const editors: EditorView[] = [];
const lightStyle = {};
const extension = () => ({});
class Compartment {
  of(value) { return { compartment: this, value }; }
  reconfigure(value) { return this.of(value); }
}
class EditorView {
  config: {
    state: { doc: string; extensions: Array<{ compartment: Compartment; value: { style: Array<{ color: string }> } }> };
  };
  updates: Array<{ effects: { compartment: Compartment; value: unknown } }>;
  destroyed: boolean;
  static lineWrapping = {};
  static updateListener = { of: extension };
  constructor(config) { this.config = config; this.updates = []; this.destroyed = false; editors.push(this); }
  dispatch(event) { assert.equal(this.destroyed, false); this.updates.push(event); }
  destroy() { this.destroyed = true; }
}
const chunks = {
  '@codemirror/state': { Compartment, EditorState: { create: value => value, tabSize: { of: extension } } },
  '@codemirror/view': { EditorView, keymap: { of: extension }, lineNumbers: extension,
    highlightActiveLine: extension, highlightActiveLineGutter: extension, drawSelection: extension },
  '@codemirror/language': { indentUnit: { of: extension }, bracketMatching: extension,
    syntaxHighlighting: (style, options) => ({ style, options }), defaultHighlightStyle: lightStyle,
    HighlightStyle: { define: styles => styles } },
  '@codemirror/autocomplete': { autocompletion: extension, closeBrackets: extension,
    closeBracketsKeymap: [], completionKeymap: [] },
  '@codemirror/commands': { defaultKeymap: [], history: extension, historyKeymap: [], indentWithTab: {} },
  '@codemirror/lang-javascript': { javascript: extension, autoCloseTags: {} },
  '@lezer/highlight': require('@lezer/highlight'),
};
const Editor = load({
  react: { useEffect: fn => effects.push(fn), useRef: value => ({ current: nextRef++ === 0 ? {} : value }) },
  'react/jsx-runtime': require('react/jsx-runtime'),
  'styled-components': { div: () => 'div' },
  'src/common/theme/chartTheme': {
    isChartDarkMode: () => dark,
    subscribeChartThemeChange: fn => { listeners.add(fn); return () => listeners.delete(fn); },
  },
}, {
  loadChunk(name) {
    assert.ok(chunks[name], name);
    const chunk = deferred();
    requests.push({ name, ...chunk });
    return chunk.promise;
  },
  console: { warn() {} },
});
function mount() {
  effects = [];
  nextRef = 0;
  Editor({ value: 'initial source' });
  return effects[0]();
}
async function main() {
  const close = mount();
  const closePeer = mount();
  const first = requests.slice();
  assert.equal(first.length, new Set(first.map(request => request.name)).size);
  for (const request of first) {
    if (request.name === '@codemirror/language') request.reject(Error('CM language chunk failed'));
    else request.resolve(chunks[request.name]);
  }
  await tick();
  assert.equal(editors.length, 0);
  close();
  closePeer();
  const unmount = mount();
  mount()();
  const retry = requests.slice(first.length);
  assert.deepEqual(retry.map(request => request.name), first.map(request => request.name));
  for (const request of retry) request.resolve(chunks[request.name]);
  await tick();
  assert.equal(editors.length, 1);
  assert.equal(listeners.size, 1);
  const editor = editors[0];
  assert.equal(editor.config.state.doc, 'initial source');
  const entry = editor.config.state.extensions.find(value => value?.compartment instanceof Compartment);
  assert.deepEqual(entry.value.style.map(rule => rule.color), [
    'var(--color-mingo-light)', 'var(--color-link-hover)', 'var(--color-success-text)',
    'var(--color-warning-border)', 'var(--color-error-text)', 'var(--color-text-tertiary)',
  ]);
  for (const listener of listeners) listener();
  assert.equal(editor.updates.length, 0);
  dark = false;
  for (const listener of listeners) listener();
  assert.equal(editor.updates[0].effects.compartment, entry.compartment);
  assert.deepEqual(editor.updates[0].effects.value, { style: lightStyle, options: { fallback: true } });
  dark = true;
  for (const listener of listeners) listener();
  assert.equal(editor.updates[1].effects.value, entry.value);
  unmount();
  assert.equal(editor.destroyed, true);
  assert.equal(listeners.size, 0);
}

main().then(
  () => console.log('Wave 18 regression passed'),
  error => { console.error(error); process.exitCode = 1; },
);
