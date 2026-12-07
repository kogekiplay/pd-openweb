const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { execFileSync } = require('node:child_process');
const { relative } = require('node:path');
const { ROOT, transformSync } = require('../../../../../../../scripts/spec-harness.ts');

const filename = __filename.replace('.wave19.spec.ts', '.tsx');
const revision = process.env['WAVE19_BASE'];
const source = revision
  ? execFileSync('git', ['show', `${revision}:${relative(ROOT, filename)}`], { cwd: ROOT, encoding: 'utf8' })
  : readFileSync(filename, 'utf8');
const code = transformSync(source, { filename }).code;

function load(modules: Record<string, unknown>, globals: Record<string, unknown> = {}) {
  const exports: Record<string, unknown> = {};
  new Function('require', 'exports', ...Object.keys(globals), code)(
    (name: string) => {
      if (!Object.hasOwn(modules, name)) throw new Error(`Unexpected import: ${name}`);
      return modules[name];
    },
    exports,
    ...Object.values(globals),
  );
  return exports;
}

process.env['NODE_ENV'] = 'development';
const { act, createElement, useState } = require('react');
const { createRoot } = require('react-dom/client');
const { Window } = require('happy-dom');
const browser = new Window();
Object.assign(globalThis, { window: browser, document: browser.document, IS_REACT_ACT_ENVIRONMENT: true });
const container = browser.document.createElement('div');
browser.document.body.append(container);
const root = createRoot(container);

const { mock } = require('node:test');
const submitted: string[] = [];
let changeInput: (value: string) => void;
const { default: TagCon } = load({
  react: require('react'),
  'react/jsx-runtime': require('react/jsx-runtime'),
  classnames: require('classnames'),
  lodash: require('lodash'),
  'prop-types': require('prop-types'),
  'src/utils/typedStyled': { span: () => 'span' },
  'ming-ui': {
    Input({ onChange, value }: { onChange: (value: string) => void; value: string }) {
      changeInput = onChange;
      return createElement('span', null, value);
    },
  },
}, { _l: (text: string) => text });

function Filter() {
  const [search, setSearch] = useState('');
  return createElement(TagCon, {
    search,
    data: [],
    needInput: true,
    onChangeInput(change: { search?: string; keywords?: string }) {
      if (change.search !== undefined) setSearch(change.search);
      if (change.keywords !== undefined) submitted.push(change.keywords);
    },
  });
}

async function main() {
  mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 0 });
  try {
    await act(async () => root.render(createElement(Filter)));
    await act(async () => changeInput('a'));
    mock.timers.tick(100);
    await act(async () => changeInput('ab'));
    assert.equal(container.querySelector('label').textContent, 'ab');
    mock.timers.tick(500);
    assert.deepEqual(submitted, ['ab'], 'Only the latest input should reach the debounce callback');
    await act(async () => changeInput('abc'));
    await act(async () => root.unmount());
    mock.timers.tick(500);
    assert.deepEqual(submitted, ['ab'], 'A pending callback survived unmount');
  } finally {
    mock.timers.reset();
    await act(async () => root.unmount());
    await browser.happyDOM.close();
  }
}

main().then(
  () => console.log('Wave 19 regression passed'),
  error => {
    console.error(error);
    process.exitCode = 1;
  },
);
