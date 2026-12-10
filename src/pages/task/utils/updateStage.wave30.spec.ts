import type { TestContext } from 'node:test';
import type { SpecHarness } from '../../../../scripts/spec-harness';

process.env['NODE_ENV'] = 'development';
const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const React: typeof import('react') = require('react');
const { act, createElement: h } = React;
const { Window }: typeof import('happy-dom') = require('happy-dom');
const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
const { resolve }: typeof import('node:path') = require('node:path');
const { createRequire }: typeof import('node:module') = require('node:module');
const { transformFileSync }: SpecHarness = require('../../../../scripts/spec-harness.ts');

const source = (name: string) => ['src', name].join('/');
const relative = (file: string) => resolve(__dirname, file);

function load(file: string, stubs: Record<string, unknown> = {}, globals: Record<string, unknown> = {}) {
  const filename = resolve(__dirname, '../../../../src', file);
  const code = transformFileSync(filename)?.code;
  assert.ok(code);
  const fixture: { exports: { default: unknown } } = { exports: { default: undefined } };
  const localRequire = createRequire(filename);
  const overrides = { _l: (text: string) => text, alert: () => {}, ...globals };
  new Function('module', 'exports', 'require', ...Object.keys(overrides), code)(
    fixture,
    fixture.exports,
    (name: string) => (name in stubs ? stubs[name] : name.endsWith('.less') ? {} : localRequire(name)),
    ...Object.values(overrides),
  );
  return fixture.exports.default;
}

function mount(t: TestContext) {
  const browser = new Window();
  const host = browser.document.createElement('div');
  browser.document.body.append(host);
  Object.assign(globalThis, {
    window: browser,
    document: browser.document,
    Element: browser.Element,
    HTMLElement: browser.HTMLElement,
    SVGElement: browser.SVGElement,
    ShadowRoot: browser.ShadowRoot,
    MutationObserver: browser.MutationObserver,
    ResizeObserver: browser.ResizeObserver,
    getComputedStyle: browser.getComputedStyle.bind(browser),
    IS_REACT_ACT_ENVIRONMENT: true,
  });
  const root = createRoot(host as unknown as HTMLElement);
  t.after(async () => {
    await act(() => root.unmount());
    await browser.happyDOM.close();
  });
  return { browser, host, root };
}

test('stage updates render only existing rating hosts and each uses its own score', async t => {
  const { browser, host } = mount(t);
  const jqueryFactory: (window: typeof browser) => typeof import('jquery') = require('jquery/factory').jQueryFactory;
  const $ = jqueryFactory(browser);
  const Score = load('ming-ui/components/Score.tsx', { './Icon': () => h('i') });
  const update = load(
    relative('updateStage.tsx'),
    {
      'ming-ui': { Score },
      [source('redux/configureStore')]: {
        getState: () => ({ task: { taskConfig: { viewType: 2, folderId: 'folder' } } }),
      },
      [source('utils/common')]: { htmlEncodeReg: (text: string) => text },
      './utils': { returnCustonValue: ({ value }: { value: string }) => value },
    },
    { $ },
  ) as (taskId: string, controls: { type: number; value: string; controlName: string; enumDefault?: number }[]) => void;
  host.innerHTML = '<div class="singleTaskStage" data-taskid="t"><div class="listStageDate"></div></div>';
  await act(() => update('t', [{ type: 2, controlName: 'Note', value: 'hello' }]));
  assert.match(host.textContent, /hello/);
  assert.equal(host.querySelectorAll('.Score-wrapper').length, 0);
  await act(() =>
    update('t', [
      { type: 28, value: '3', controlName: 'Stars', enumDefault: 1 },
      { type: 28, value: '8', controlName: 'Number', enumDefault: 0 },
    ]),
  );
  const scores = [...host.querySelectorAll('.Score-wrapper')];
  assert.deepEqual(
    scores.map(score => score.querySelectorAll('.ant-rate-star').length),
    [5, 10],
  );
  assert.deepEqual(
    scores.map(score => score.querySelectorAll('.ant-rate-star-full').length),
    [3, 8],
  );
  await act(() => update('t', [{ type: 28, value: '0', controlName: 'Stars', enumDefault: 1 }]));
  assert.equal(host.querySelectorAll('.listStageCustomItemStar').length, 0);
  host.querySelector('.singleTaskStage')!.remove();
  await act(() => update('t', [{ type: 28, value: '8', controlName: 'Gone', enumDefault: 0 }]));
  assert.equal(host.querySelectorAll('.Score-wrapper').length, 0);
});
