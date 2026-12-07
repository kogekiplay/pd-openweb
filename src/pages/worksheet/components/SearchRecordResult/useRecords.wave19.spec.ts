const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { execFileSync } = require('node:child_process');
const { relative } = require('node:path');
const { deferred, ROOT, transformSync } = require('../../../../../scripts/spec-harness.ts');

const filename = __filename.replace('.wave19.spec.ts', '.ts');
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

const requests: Array<{ keyWords: string; pending: ReturnType<typeof deferred> }> = [];
const errors: unknown[] = [];
const { useRecords } = load({
  react: require('react'),
  'src/api/worksheet': {
    getFilterRows({ keyWords }: { keyWords: string }) {
      const pending = deferred();
      requests.push({ keyWords, pending });
      return pending.promise;
    },
  },
  'worksheet/common/WorkSheetFilter/util': {},
}) as { useRecords: (args: object) => { records: string[]; controls: string[]; loading: boolean } };

function Search({ keyWords }: { keyWords: string }) {
  const { records, controls, loading } = useRecords({
    worksheetId: 'sheet', keyWords, isGetWorksheet: true, onError: (error: unknown) => errors.push(error),
  });
  return createElement('span', null, JSON.stringify({ records, controls, loading }));
}

async function main() {
  try {
    await act(async () => root.render(createElement(Search, { keyWords: 'A' })));
    await act(async () => root.render(createElement(Search, { keyWords: 'B' })));
    assert.deepEqual(requests.map(request => request.keyWords), ['A', 'B']);
    await act(async () => requests[1].pending.resolve({ resultCode: 1, data: ['B'], template: { controls: ['B'] } }));
    const current = JSON.stringify({ records: ['B'], controls: ['B'], loading: false });
    assert.equal(container.textContent, current);
    await act(async () => requests[0].pending.resolve({ resultCode: 1, data: ['A'], template: { controls: ['A'] } }));
    assert.equal(container.textContent, current, 'A arrived late and overwrote B');
    assert.deepEqual(errors, []);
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
