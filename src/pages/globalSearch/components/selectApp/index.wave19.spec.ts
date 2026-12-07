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

const requests: Array<{ projectId: string; pending: ReturnType<typeof deferred> }> = [];
const { default: SelectApp } = load({
  react: require('react'),
  'react/jsx-runtime': require('react/jsx-runtime'),
  '@rc-component/trigger': ({ popup }: { popup: unknown }) => popup,
  'ming-ui': { Icon: () => null, Input: () => null, SvgIcon: () => null },
  'src/api/homeApp': {
    getMyApp({ projectId }: { projectId: string }) {
      const pending = deferred();
      requests.push({ projectId, pending });
      return pending.promise;
    },
  },
  './index.less': {},
}, { _l: (text: string) => text });

async function main() {
  const render = (projectId: string) => root.render(createElement(SelectApp, { projectId, filterIds: [] }));
  try {
    await act(async () => render('A'));
    await act(async () => render('B'));
    assert.deepEqual(requests.map(request => request.projectId), ['A', 'B']);
    await act(async () => requests[1].pending.resolve({ apps: [{ id: 'B', name: 'B app' }] }));
    assert.equal(container.querySelector('ul').textContent, 'B app');
    await act(async () => requests[0].pending.resolve({ apps: [{ id: 'A', name: 'A app' }] }));
    assert.equal(container.querySelector('ul').textContent, 'B app', 'Late A apps replaced B apps');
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
