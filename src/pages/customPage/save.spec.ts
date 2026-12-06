const assert = require('node:assert/strict');
const path = require('node:path');
const { EventEmitter } = require('node:events');
const { test } = require('node:test');
const { transformFileSync, deferred } = require('../../../scripts/spec-harness.ts');

const { code } = transformFileSync(path.join(__dirname, 'index.tsx'));
const execute = new Function('exports', 'require', 'alert', '_l', code);

function fixture() {
  const emitter = new EventEmitter();
  const errors: string[] = [];
  const loading: boolean[] = [];
  const updates: unknown[] = [];
  const filters = deferred();
  let saves = 0;
  const stubs: Record<string, unknown> = {
    react: require('react'),
    'react-redux': { connect: () => (component: unknown) => component },
    lodash: require('lodash'),
    'styled-components': { div: () => () => null },
    'src/common/latestRequest': require('../../common/latestRequest.ts'),
    'src/api/worksheet': { saveFiltersGroup: () => filters.promise },
    'statistics/api/custom.js': {
      savePage: () => {
        saves++;
      },
    },
    'src/utils/common': { emitter },
    './util': {
      enumWidgetType: { filter: 6 },
      syncThemeConfig: (config: object, pageStyleType: string) => ({ ...config, pageStyleType }),
    },
  };
  const exports: {
    default?: new (props: object) => {
      componentDidMount(): void;
      componentWillUnmount(): void;
      getPageData(): Promise<void>;
      dealComponents(data: unknown): unknown;
      handleSave(): Promise<void>;
    };
  } = {};
  execute(
    exports,
    (name: string) => stubs[name] || {},
    (error: string) => errors.push(error),
    (text: string) => text,
  );
  assert.ok(exports.default);
  const page = new exports.default({
    ids: { appId: 'app', worksheetId: 'page' },
    components: [{ type: 6, id: 'filter', filter: { filters: [] } }],
    config: { pageStyleType: 'light', editFlag: true },
    updateSaveLoading: (value: boolean) => loading.push(value),
    updatePageInfo: (patch: unknown) => updates.push(patch),
  });
  return { page, filters, errors, loading, saves: () => saves, emitter, updates };
}

test('a failed filter-group save clears loading and exits before saving the page', async () => {
  const { page, filters, errors, loading, saves } = fixture();
  page.dealComponents = components => components;
  const finished = page.handleSave();
  assert.deepEqual(loading, [true]);
  filters.reject(new Error('offline'));
  await finished;
  assert.deepEqual(loading, [true, false]);
  assert.equal(saves(), 0);
  assert.deepEqual(errors, ['保存失败']);
});

test('the page editor recomputes its theme on the global event until it unmounts', () => {
  const { page, emitter, updates } = fixture();
  page.getPageData = async () => {};
  page.componentDidMount();
  emitter.emit('CHANGE_THEME_MODE', 'dark');
  assert.deepEqual(updates.at(-1), { config: { pageStyleType: 'dark', editFlag: true } });
  page.componentWillUnmount();
  emitter.emit('CHANGE_THEME_MODE', 'dark');
  assert.deepEqual(updates.at(-1), { loadFilterComponentCount: 0 });
});
