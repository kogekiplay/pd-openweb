const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { execFileSync } = require('node:child_process');
const { relative } = require('node:path');
const { deferred, ROOT, transformSync } = require('../../../../scripts/spec-harness.ts');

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
const { act, createElement, useState } = require('react');
const { createRoot } = require('react-dom/client');
const { Window } = require('happy-dom');
const browser = new Window();
Object.assign(globalThis, { window: browser, document: browser.document, IS_REACT_ACT_ENVIRONMENT: true });
const container = browser.document.createElement('div');
browser.document.body.append(container);
const root = createRoot(container);

const requests: Array<{ worksheetId: string; pending: ReturnType<typeof deferred> }> = [];
const cacheClears: string[] = [];
const { useSheetInfo } = load({
  react: require('react'),
  'react-use': {
    useSetState(initial: object) {
      const [state, setState] = useState(initial);
      return [state, (patch: object) => setState((previous: object) => ({ ...previous, ...patch }))];
    },
  },
  lodash: require('lodash'),
  'src/api/appManagement': {},
  'src/api/worksheet': {
    getWorksheetInfo({ worksheetId }: { worksheetId: string }) {
      const pending = deferred();
      requests.push({ worksheetId, pending });
      return pending.promise;
    },
  },
  'src/utils/app': { getTranslateInfo: () => ({}) },
}, {
  window: {
    clearLocalDataTime({ requestData }: { requestData: { worksheetId: string } }) {
      cacheClears.push(requestData.worksheetId);
    },
  },
}) as { useSheetInfo: (args: object) => { data: { info?: { name: string } }; loading: boolean } };

function Sheet({ worksheetId }: { worksheetId: string }) {
  const { data, loading } = useSheetInfo({ worksheetId });
  return createElement('span', null, `${data.info?.name ?? ''}:${loading}`);
}

async function main() {
  try {
    await act(async () => root.render(createElement(Sheet, { worksheetId: 'A' })));
    await act(async () => root.render(createElement(Sheet, { worksheetId: 'B' })));
    assert.deepEqual(requests.map(request => request.worksheetId), ['A', 'B'], 'B was blocked by A');
    await act(async () => requests[1].pending.resolve({ resultCode: 1, roleType: 2, name: 'B' }));
    assert.equal(container.textContent, 'B:false');
    await act(async () => requests[0].pending.resolve({ resultCode: 1, roleType: 2, name: 'A' }));
    assert.equal(container.textContent, 'B:false', 'A arrived late and overwrote B');
    assert.deepEqual(cacheClears, ['B']);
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
