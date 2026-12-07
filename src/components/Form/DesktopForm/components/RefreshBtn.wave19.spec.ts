const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { execFileSync } = require('node:child_process');
const { relative } = require('node:path');
const { deferred, ROOT, transformSync } = require('../../../../../scripts/spec-harness.ts');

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
const { act, createElement } = require('react');
const { createRoot } = require('react-dom/client');
const { Window } = require('happy-dom');
const browser = new Window();
Object.assign(globalThis, { window: browser, document: browser.document, IS_REACT_ACT_ENVIRONMENT: true });
const container = browser.document.createElement('div');
browser.document.body.append(container);
const root = createRoot(container);

const requests: Array<ReturnType<typeof deferred>> = [];
const changes: unknown[][] = [];
const notices: unknown[][] = [];
const { default: RefreshBtn } = load({
  react: require('react'),
  'react/jsx-runtime': require('react/jsx-runtime'),
  classnames: require('classnames'),
  'ming-ui/antd-components': { Tooltip: ({ children }: { children: unknown }) => children },
  'src/api/worksheet': {
    refreshSummary() {
      const pending = deferred();
      requests.push(pending);
      return pending.promise;
    },
  },
}, { _l: (text: string) => text, alert: (...args: unknown[]) => notices.push(args) });

async function main() {
  const item = { controlId: 'summary', value: 'old' };
  const click = () => container.querySelector('.RefreshBtn').click();
  try {
    await act(async () => root.render(createElement(RefreshBtn, {
      item, recordId: 'row', worksheetId: 'sheet', onChange: (...args: unknown[]) => changes.push(args),
    })));
    await act(async () => click());
    assert.equal(requests.length, 1);
    assert.ok(container.querySelector('.isLoading'));
    await act(async () => {
      requests[0].reject(new Error('summary-offline'));
      await new Promise(resolve => setImmediate(resolve));
    });
    assert.equal(container.querySelector('.isLoading'), null);
    assert.deepEqual(changes, []);
    await act(async () => click());
    assert.equal(requests.length, 2);
    await act(async () => requests[1].resolve('new'));
    assert.deepEqual(changes, [['new', 'summary', item]]);
    assert.deepEqual(notices, [['刷新失败', 3]]);
  } finally {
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
