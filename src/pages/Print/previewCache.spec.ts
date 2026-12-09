import type { SpecHarness } from '../../../scripts/spec-harness';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { test }: typeof import('node:test') = require('node:test');
const { renderToStaticMarkup }: typeof import('react-dom/server') = require('react-dom/server');
const harness: SpecHarness = require('../../../scripts/spec-harness.ts');
const compiled = harness.transformFileSync(path.join(__dirname, 'index.tsx'));
assert.ok(compiled?.code);

type Preview = {
  state: { isLoading: boolean; error: boolean | 'previewCache'; basicRowId: string; params: Record<string, unknown> };
  setState: (state: Partial<Preview['state']>, done?: () => void) => void;
  getParamFn: (done?: () => void) => Promise<void>;
  getWorksheet: () => void;
  render: () => import('react').ReactElement<{ className: string }>;
};

function fixture(get: () => Promise<{ data: string | null }>, mobile = false) {
  const module = { exports: {} };
  const pathname = '/printForm/app/worksheet/preview/print/key';
  const environment = {
    location: { href: `https://example.test${pathname}`, pathname },
    window: { innerHeight: 600 },
    safeParse: JSON.parse,
    _l: (value: string) => value,
  };
  new Function('module', 'exports', 'require', ...Object.keys(environment), compiled.code)(
    module,
    module.exports,
    (name: string) => {
      if (name === 'src/api/webCache') return { get };
      if (name === 'src/utils/common') return { browserIsMobile: () => mobile };
      if (name === 'src/utils/pssId') return { getPssId: () => undefined };
      if (name === './core/config') return { typeForCon: { PREVIEW: 'preview' } };
      if (['react', 'react/jsx-runtime', 'lodash'].includes(name)) return require(name);
      return {};
    },
    ...Object.values(environment),
  );
  const { default: PrintForm } = module.exports as { default: new (props: object) => Preview };
  const page = new PrintForm({ match: { params: { key: 'key', appId: 'app' } } });
  const calls = { worksheet: 0, next: 0 };
  page.setState = (state, done) => {
    page.state = { ...page.state, ...state };
    done?.();
  };
  page.getWorksheet = () => {
    calls.worksheet++;
  };
  const next = () => {
    calls.next++;
  };
  return { page, calls, next };
}

test('null and rejected preview-cache requests render the error and never continue', async () => {
  for (const get of [
    async () => ({ data: null }),
    async () => {
      throw new Error('offline');
    },
  ]) {
    for (const mobile of [false, true]) {
      const { page, calls, next } = fixture(get, mobile);
      await page.getParamFn(mobile ? next : undefined);
      assert.equal(page.state.isLoading, false);
      assert.equal(page.state.error, 'previewCache');
      assert.match(page.render().props.className, /\berror\b/);
      assert.match(renderToStaticMarkup(page.render()), /加载失败，请重试/);
      assert.deepEqual(calls, { worksheet: 0, next: 0 });
    }
  }
});

test('a populated preview cache continues exactly once with the saved worksheet and row', async () => {
  for (const mobile of [false, true]) {
    const { page, calls, next } = fixture(
      async () => ({
        data: JSON.stringify({ worksheetId: 'cached-sheet', rowIds: ['cached-row'], name: 'template' }),
      }),
      mobile,
    );
    await page.getParamFn(mobile ? next : undefined);
    assert.equal(page.state.error, false);
    assert.equal(page.state.params['worksheetId'], 'cached-sheet');
    assert.equal(page.state.basicRowId, 'cached-row');
    assert.deepEqual(calls, { worksheet: mobile ? 0 : 1, next: mobile ? 1 : 0 });
  }
});
