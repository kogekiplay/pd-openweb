import type { SpecHarness } from '../../../scripts/spec-harness';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const harness: SpecHarness = require('../../../scripts/spec-harness.ts');

function load(file: string, mocks: Record<string, unknown>, globals: Record<string, unknown> = {}) {
  const compiled = harness.transformFileSync(path.join(__dirname, file), {
    plugins: ['@babel/plugin-transform-dynamic-import', '@babel/plugin-transform-modules-commonjs'],
  });
  assert.ok(compiled?.code);
  const module = { exports: {} };
  new Function('module', 'exports', 'require', ...Object.keys(globals), compiled.code)(
    module,
    module.exports,
    (name: string) => name in mocks ? mocks[name] : require(name),
    ...Object.values(globals),
  );
  return module.exports;
}

async function main() {
  const { FILL_STATUS } = load('enum.ts', {}) as { FILL_STATUS: Record<string, string> };
  const shareId = 'a'.repeat(32);
  const location = { pathname: '/form/invalid', search: '' };
  const alerts: string[] = [];
  const messages: unknown[] = [];
  const window = {
    location,
    isWeiXin: false,
    addEventListener() {},
    removeEventListener() {},
    parent: { postMessage: (...args: unknown[]) => messages.push(args) },
  };
  const data = {
    shareId,
    appId: 'app',
    projectId: 'project',
    worksheetId: 'sheet',
    visibleType: 2,
    isWithinLimitWriteTime: true,
    weChatSetting: {},
    writeScope: 1,
    hidedControlIds: [],
    originalControls: [],
    controls: [],
    abilityExpand: { autoFillField: {} },
  };
  const shareImports: Array<ReturnType<typeof harness.deferred<{ default: (options: unknown) => void }>>> = [];
  const shareCalls: unknown[] = [];
  let name = 'Initial';
  let failure = '';
  let requests = 0;
  const action = load('action.ts', {
    'src/api/global': {},
    'src/api/login': {},
    'src/api/publicWorksheet': {
      async getPublicWorksheet() {
        requests++;
        if (failure === 'restriction') throw { errorCode: 300016 };
        return { ...data, name, cacheDraft: failure === 'form' };
      },
    },
    'src/api/worksheet': {
      async getControlRules() {
        if (failure === 'rules') throw null;
        return [{ id: 'rule' }];
      },
    },
    'src/common/preall': () => {},
    'src/components/Form/core/utils': {},
    'src/pages/FormExtend/enum': { themes: [] },
    'src/pages/FormExtend/utils': { getDisabledControls: () => [], overridePos: () => [] },
    'src/pages/widgetConfig/config/widget': {},
    'src/utils/app': {
      getTranslateInfo: () => ({}),
      async shareGetAppLangDetail() {
        if (failure === 'translation') throw new Error('translation');
      },
    },
    'src/utils/common': {},
    'src/utils/control': {},
    'src/utils/pssId': {},
    'src/utils/translate': {
      replaceAdvancedSettingTranslateInfo: () => ({}),
      replaceControlsTranslateInfo: () => [],
      replaceRulesTranslateInfo: (_app: string, _sheet: string, rules: unknown) => rules,
    },
    '../FormExtend/enum': {},
    '../widgetConfig/util': {},
    './enum': { FILL_STATUS },
    './utils': { canSubmitByLimitFrequency: () => true },
    localforage: { getItem: () => Promise.reject(new Error('draft data')) },
  }, {
    window,
    location,
    md: { global: { Account: {} } },
    localStorage: { getItem: () => null },
    getCurrentLangCode: () => 'en',
    safeLocalStorageSetItem() {},
  });
  const stubs = [
    'ming-ui', 'ming-ui/components/DocumentTitle', 'worksheet/components/Basics',
    'worksheet/components/ShareState', 'src/components/PublicAppLangDropdown', 'src/components/restrictAccessStatus',
    'src/components/ShareCardConfig', 'src/components/ShareCardConfig/config', 'src/common/theme/palette',
    'src/common/theme/applyThemeVars',
    'src/pages/FormExtend/pageConfig', 'src/pages/FormExtend/PublicWorksheetConfig/components/BgContainer',
    'src/pages/FormExtend/PublicWorksheetConfig/components/Qr', 'src/pages/FormExtend/utils', 'src/utils/common',
    './payment', './FillWorksheet', './NotFillStatus', './utils', './index.less',
  ];
  const { default: PublicWorksheet } = load('PublicWorksheet.tsx', {
    ...Object.fromEntries(stubs.map(name => [name, {}])),
    './action': action,
    './enum': { FILL_STATUS },
    'src/components/ShareCardConfig/config': { SHARECARDTYPS: { PUBLICWORKSHEET: 'public-worksheet' } },
    get ['src/components/ShareCardConfig']() {
      const pending = harness.deferred<{ default: (options: unknown) => void }>();
      shareImports.push(pending);
      return Object.assign(pending.promise, { __esModule: true });
    },
  }, { window, location, _l: (value: string) => value, alert: (text: string) => alerts.push(text) }) as {
    default: new (props: object) => {
      state: Record<string, unknown>;
      setState: (values: object) => void;
      componentDidMount: () => void;
      componentWillUnmount: () => void;
      loadPublicWorksheet: () => Promise<void>;
      notifyParentSubmitted: () => void;
    };
  };
  function mount() {
    const page = new PublicWorksheet({});
    page.setState = values => { page.state = { ...page.state, ...values }; };
    page.componentDidMount();
    return page;
  }
  const invalid = mount();
  assert.equal(requests, 0);
  assert.equal(invalid.state['loading'], false);
  assert.equal(invalid.state['status'], FILL_STATUS['CLOSE']);
  assert.equal(alerts.length, 1);
  invalid.componentWillUnmount();

  location.pathname = `/form/${shareId}`;
  failure = 'rules';
  const valid = mount();
  for (const mode of ['rules', 'translation', 'form']) {
    failure = mode;
    await valid.loadPublicWorksheet();
    assert.equal(valid.state['loading'], false, mode);
    assert.equal(valid.state['loadError'], true, mode);
  }
  failure = 'restriction';
  window.isWeiXin = true;
  await valid.loadPublicWorksheet();
  assert.equal(valid.state['status'], 300016);
  assert.equal(valid.state['loadError'], false);
  assert.equal(shareImports.length, 0, 'Restricted forms cannot load WeChat sharing');
  failure = '';
  window.isWeiXin = false;
  await valid.loadPublicWorksheet();
  assert.equal(valid.state['status'], FILL_STATUS['NORMAL']);
  assert.deepEqual(valid.state['rules'], [{ id: 'rule' }]);
  assert.equal(valid.state['loading'], false);
  valid.notifyParentSubmitted();
  assert.deepEqual(messages, [[{ type: 'PUBLIC_WORKSHEET_SUBMITTED', worksheetId: 'sheet' }, '*']]);
  assert.equal(shareImports.length, 0, 'Ordinary browsers cannot load WeChat sharing');

  window.isWeiXin = true;
  const share = { default: (options: unknown) => { shareCalls.push(options); } };
  const flush = () => new Promise<void>(resolve => setImmediate(resolve));
  name = 'Old Form';
  await valid.loadPublicWorksheet();
  name = 'Current Form';
  await valid.loadPublicWorksheet();
  const [oldImport, currentImport] = shareImports;
  assert.ok(oldImport && currentImport);
  currentImport.resolve(share);
  await flush();
  oldImport.resolve(share);
  await flush();
  assert.deepEqual(shareCalls, [{
    title: 'Current Form - 公开填写',
    desc: '请填写内容',
    projectId: 'project',
    worksheetId: 'sheet',
    type: 'public-worksheet',
  }]);

  await valid.loadPublicWorksheet();
  const lastImport = shareImports.at(-1);
  assert.ok(lastImport && lastImport !== currentImport);
  valid.componentWillUnmount();
  lastImport.resolve(share);
  await flush();
  assert.equal(shareCalls.length, 1, 'Unmounted forms cannot initialize WeChat sharing');

  // Verify dark-mode dynamic buildThemeVars, MutationObserver theme switching, and applyAppTheme sync
  let currentDataTheme: string | null = 'dark';
  let observerCallback: (() => void) | null = null;
  let observerObserved = false;
  let observerDisconnected = false;
  const buildThemeCalls: Array<[string, string]> = [];
  const appliedThemes: string[] = [];
  const fakeDocument = {
    documentElement: {
      getAttribute: (attr: string) => (attr === 'data-theme' ? currentDataTheme : null),
    },
  };
  class FakeMutationObserver {
    constructor(cb: () => void) {
      observerCallback = cb;
    }
    observe(_target: unknown, _options: unknown) {
      observerObserved = true;
    }
    disconnect() {
      observerDisconnected = true;
    }
  }
  const { default: DarkPublicWorksheet, readDocThemeMode } = load('PublicWorksheet.tsx', {
    ...Object.fromEntries(stubs.map(stubName => [stubName, {}])),
    'src/common/theme/palette': {
      PLATFORM_PRIMARY: '#1677ff',
      buildThemeVars: (seed: string, mode: string) => {
        buildThemeCalls.push([seed, mode]);
        return { '--test-mode': mode, '--test-seed': seed };
      },
    },
    'src/common/theme/applyThemeVars': {
      applyAppTheme: (seed: string) => appliedThemes.push(seed),
    },
    'src/pages/FormExtend/pageConfig': {
      readPageConfig: () => ({ themeBgColor: '#1677ff', themeColor: '' }),
      getPageThemeColor: ({ themeBgColor }: { themeBgColor?: string }) => themeBgColor || '#1677ff',
    },
    'src/pages/FormExtend/utils': { getPageConfig: () => ({}) },
    './action': action,
    './enum': { FILL_STATUS },
  }, {
    window,
    location,
    document: fakeDocument,
    MutationObserver: FakeMutationObserver,
    _l: (value: string) => value,
    alert: (text: string) => alerts.push(text),
  }) as {
    default: new (props: object) => {
      state: Record<string, unknown>;
      setState: (values: object) => void;
      componentDidMount: () => void;
      componentWillUnmount: () => void;
      getFormThemeVars: (seed?: string, mode?: string) => Record<string, string>;
    };
    readDocThemeMode: () => string;
  };
  assert.equal(readDocThemeMode(), 'dark');
  const darkPage = new DarkPublicWorksheet({});
  darkPage.setState = values => { darkPage.state = { ...darkPage.state, ...values }; };
  assert.equal(darkPage.state['themeMode'], 'dark');
  darkPage.componentDidMount();
  assert.equal(observerObserved, true, 'MutationObserver must observe documentElement data-theme');
  assert.deepEqual(appliedThemes, ['#1677ff'], 'Non-preview mount must sync form theme to documentElement');
  assert.deepEqual(darkPage.getFormThemeVars('#1677ff'), { '--test-mode': 'dark', '--test-seed': '#1677ff' });
  assert.deepEqual(buildThemeCalls, [['#1677ff', 'dark']]);

  currentDataTheme = 'light';
  assert.ok(observerCallback);
  (observerCallback as () => void)();
  assert.equal(darkPage.state['themeMode'], 'light');
  assert.deepEqual(darkPage.getFormThemeVars('#1677ff'), { '--test-mode': 'light', '--test-seed': '#1677ff' });
  assert.deepEqual(buildThemeCalls, [['#1677ff', 'dark'], ['#1677ff', 'light']]);

  darkPage.componentWillUnmount();
  assert.equal(observerDisconnected, true, 'MutationObserver must disconnect on unmount');
}

main().catch(error => { console.error(error); process.exitCode = 1; });
