// React.act is available in the development build, including when invoked by release.
process.env['NODE_ENV'] = 'development';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { test }: typeof import('node:test') = require('node:test');
const React: typeof import('react') = require('react');
const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
const { Window }: typeof import('happy-dom') = require('happy-dom');
const {
  deferred,
  transformFileSync,
}: import('../../../scripts/spec-harness').SpecHarness = require('../../../scripts/spec-harness.ts');

test('public form chunks follow state and content, and failed chunks can be retried', async () => {
  const browser = new Window({ url: `https://example.test/public/form/${'a'.repeat(32)}` });
  const { document } = browser;
  Reflect.set(browser, 'platformENV', { isOverseas: true });
  const globals = { window: browser, document, location: browser.location, IS_REACT_ACT_ENVIRONMENT: true };
  Object.assign(globalThis, globals);
  const target = document.createElement('div');
  document.body.append(target);
  const root = createRoot(target as unknown as HTMLElement);
  const chunks: string[] = [];
  const preparedControls: unknown[][] = [];
  const area = {
    worksheetId: 'sheet',
    writeScope: 1,
    abilityExpand: { allowViewChange: { isAllowViewChange: false } },
  };
  const cache = new Map<string, unknown>();
  const container = ({ children, onClick }: { children?: import('react').ReactNode; onClick?: () => void }) =>
    React.createElement('div', { onClick }, children);
  const styled = Object.assign((component: import('react').ComponentType) => () => component, {
    div: () => container, span: () => container,
  });
  const icon = ({ icon, onClick }: { icon: string; onClick?: () => void }) => React.createElement('button', { onClick, 'data-icon': icon });
  let mobile = false;
  let popupMounts = 0;
  let popupUnmounts = 0;
  let languageRequests = 0;
  let historyRequests = 0;
  let query: Record<string, string> = {};
  const fillImport = deferred<never>();
  let richTextFails = true;
  const passwordImport = deferred<{
    VerificationPass: () => import('react').ReactElement;
  }>();
  const modules: Record<string, unknown> = {
    'styled-components': styled,
    'ming-ui': {
      Icon: icon,
      LoadDiv: container,
      ScrollView: container,
      Skeleton: () => React.createElement('div', { 'data-skeleton': true }),
      Button: ({ children, onClick }: { children?: import('react').ReactNode; onClick?: () => void }) =>
        React.createElement('button', { onClick }, children),
      Dialog: ({
        visible,
        children,
        footer,
      }: {
        visible: boolean;
        children: import('react').ReactNode;
        footer?: import('react').ReactNode;
      }) => (visible ? React.createElement(React.Fragment, null, children, footer) : null),
    },
    'antd': { Dropdown: container, Menu: container },
    'ming-ui/antd-components': { Tooltip: container },
    'src/api/fixedData': { loadLangList: async () => { languageRequests++; return { en: { localLang: 'English' } }; } },
    'src/common/langConfig': { getAppLangCode: (lang: string) => lang },
    'src/utils/app': { PUBLIC_APP_BASE_LANG: 'base' },
    'antd-mobile/es/components/popup': {
      default: function Popup({ visible, children }: { visible: boolean; children: import('react').ReactNode }) {
        React.useEffect(() => {
          popupMounts++;
          return () => { popupUnmounts++; };
        }, []);
        return React.createElement('div', { 'data-language-popup': visible }, visible ? children : null);
      },
      __esModule: true,
    },
    'ming-ui/components/RichText': ({ data }: { data: string }) => React.createElement('p', null, data),
    'worksheet/components/Basics': { Absolute: container, FormTopImgCon: container, Hr: container },
    'src/common/theme/palette': { buildThemeVars: () => ({}), PLATFORM_PRIMARY: '#1677ff' },
    'src/common/theme/applyThemeVars': { applyAppTheme: () => {} },
    'src/pages/FormExtend/pageConfig': {
      readPageConfig: () => ({ showQrcode: true, layout: 1 }),
      getPageThemeColor: () => '#1677ff',
    },
    'src/pages/FormExtend/PublicWorksheetConfig/components/BgContainer': container,
    'src/pages/FormExtend/PublicWorksheetConfig/components/Qr': ({ url }: { url: string }) =>
      React.createElement('div', null, `QR:${url}`),
    'src/pages/FormExtend/utils': { getPageConfig: () => ({}) },
    'src/api/publicWorksheet': {
      async queryHistoryRows() {
        historyRequests++;
        return { resultCode: 1, count: 1, data: [{ rowid: 'row', ctime: '2026-12-05' }] };
      },
    },
    'src/utils/common': { browserIsMobile: () => mobile, getRequest: () => query },
    'src/utils/control': { getTitleTextFromControls: () => 'Existing response' },
    'src/utils/controlCommon': { getRgbaByColor: () => '' },
    'src/components/Form': () => null,
    'src/components/Form/core/DataFormatBase': { prepareDataFormat: (controls: unknown[]) => preparedControls.push(controls) },
    './utils': { canSubmitByLimitFrequency: () => true },
    './payment': { PublicInvoiceButton: () => null },
  };
  const load = (file: string): unknown => {
    if (cache.has(file)) return cache.get(file);
    const compiled = transformFileSync(path.join(__dirname, file), {
      plugins: ['@babel/plugin-transform-dynamic-import', '@babel/plugin-transform-modules-commonjs'],
    });
    assert.ok(compiled?.code);
    const module = { exports: {} };
    new Function('module', 'exports', 'require', '_l', 'safeParse', 'setTimeout', 'getCurrentLang', compiled.code)(
      module,
      module.exports,
      (name: string) => {
        if (name === './enum') return load('enum.ts');
        if (name === 'src/components/PublicAppLangDropdown') {
          chunks.push('Languages');
          return load('../../components/PublicAppLangDropdown/index.tsx');
        }
        if (name === 'antd-mobile/es/components/popup') chunks.push('LanguagePopup');
        if (name === './action') {
          const action = load('action.ts') as object;
          return {
            ...action,
            getPublicWorksheet: (_request: unknown, callback: (info: object) => void) =>
              callback({ publicWorksheetInfo: area, status: 'NEED_FILL_PASSWORD', formData: [], rules: [] }),
          };
        }
        if (name === 'worksheet/components/ShareState') {
          chunks.push('Password');
          return chunks.filter(chunk => chunk === 'Password').length === 1
            ? Object.assign(passwordImport.promise, { __esModule: true })
            : { VerificationPass: () => React.createElement('p', null, 'Password ready') };
        }
        if (name === './FillWorksheet') {
          chunks.push('FillWorksheet');
          if (chunks.filter(chunk => chunk === 'FillWorksheet').length === 1) {
            return Object.assign(fillImport.promise, { __esModule: true });
          }
          return load('FillWorksheet.tsx');
        }
        if (name === 'ming-ui/components/Dialog') {
          chunks.push('DescriptionDialog');
          return (modules['ming-ui'] as { Dialog: unknown }).Dialog;
        }
        if (name === 'ming-ui/components/RichText') {
          chunks.push('RichText');
          if (richTextFails) throw new Error('description chunk unavailable');
        }
        if (name === './FilledRecord' || name === './NotFillStatus') {
          chunks.push(name);
          return load(`${name.slice(2)}.tsx`);
        }
        if (name.endsWith('/Qr')) chunks.push('Qr');
        if (Object.hasOwn(modules, name)) return modules[name];
        if (
          [
            'react',
            'react/jsx-runtime',
            'react-use',
            '@ant-design/colors',
            '@ctrl/tinycolor',
            'classnames',
            'lodash',
            'moment',
            'prop-types',
          ].includes(name)
        )
          return require(name);
        return () => null;
      },
      (value: string) => value,
      (text: string | undefined) => (text ? JSON.parse(text) : {}),
      (callback: () => void) => callback(),
      () => 'en',
    );
    cache.set(file, module.exports);
    return module.exports;
  };
  type Page = import('react').Component<object, Record<string, unknown>>;
  const { default: PublicWorksheet } = load('PublicWorksheet.tsx') as { default: new (props: object) => Page };
  const ref = React.createRef<Page>();
  const update = (state: Record<string, unknown>) => React.act(async () => ref.current?.setState(state));
  const press = async (text: string) => {
    const button = [...target.querySelectorAll('button')].find(node => node.textContent === text);
    assert.ok(button, text);
    await React.act(async () => {
      button.click();
    });
  };
  try {
    await React.act(async () => root.render(React.createElement(PublicWorksheet, { ref })));
    assert.deepEqual(chunks, ['Password']);
    assert.equal(target.querySelectorAll('[data-skeleton]').length, 1);
    await React.act(async () => {
      passwordImport.reject(new Error('password chunk unavailable'));
    });
    assert.match(target.textContent, /加载失败，请重试/);
    await press('重试');
    assert.match(target.textContent, /Password ready/);
    assert.deepEqual(chunks.splice(0), ['Password', 'Password']);

    const emptyInstructions = {
      ...area,
      extendDatas: { preFillDesc: JSON.stringify({ enable: true, buttonName: 'Continue' }) },
    };
    await update({ status: 'NORMAL', publicWorksheetInfo: emptyInstructions });
    assert.deepEqual(chunks, ['FillWorksheet', 'DescriptionDialog']);
    assert.equal(target.querySelectorAll('[data-skeleton]').length, 3);
    await React.act(async () => {
      fillImport.reject(new Error('fill chunk unavailable'));
    });
    assert.match(target.textContent, /加载失败，请重试/);
    await press('重试');
    assert.deepEqual(chunks.splice(0), ['FillWorksheet', 'DescriptionDialog', 'FillWorksheet']);
    assert.doesNotMatch(target.textContent, /加载失败，请重试|Password ready/);
    const described = {
      ...area,
      desc: 'Form description',
      extendDatas: {
        preFillDesc: JSON.stringify({ enable: true, content: 'Before filling', buttonName: 'Continue' }),
      },
    };
    await update({ publicWorksheetInfo: described });
    assert.deepEqual(chunks, ['RichText']);
    assert.equal(target.querySelectorAll('[role="alert"]').length, 2);
    richTextFails = false;
    await press('重试');
    assert.deepEqual(chunks.splice(0), ['RichText', 'RichText']);
    assert.match(target.textContent, /Form description/);
    assert.match(target.textContent, /Before filling/);
    await press('Continue');
    assert.match(target.textContent, /Form description/);
    assert.doesNotMatch(target.textContent, /Before filling/);
    query = { description: 'no' };
    await update({ publicWorksheetInfo: described });
    assert.doesNotMatch(target.textContent, /Form description/);
    assert.deepEqual(chunks, []);
    await update({ status: 'NEED_FILL_PASSWORD' });
    assert.match(target.textContent, /Password ready/);
    await update({ status: 'NORMAL', publicWorksheetInfo: area });
    assert.doesNotMatch(target.textContent, /Password ready/);
    assert.deepEqual(chunks, []);
    assert.equal(historyRequests, 0);
    const textControls = [{ type: 2, controlId: 'text' }];
    await update({ formData: textControls });
    assert.deepEqual(preparedControls, []);
    const formulaControls = [{ type: 31, controlId: 'formula' }];
    await update({ formData: formulaControls });
    assert.deepEqual(preparedControls, [formulaControls]);
    await update({ formData: textControls });
    const qrIcon = target.querySelector('.qrIcon');
    assert.ok(qrIcon);
    await React.act(async () => {
      qrIcon.dispatchEvent(new browser.MouseEvent('mouseover', { bubbles: true }));
    });
    assert.deepEqual(chunks, ['Qr']);
    assert.match(target.textContent, new RegExp(`QR:${browser.location.href}`));
    const historyAllowed = { ...area, abilityExpand: { allowViewChange: { isAllowViewChange: true } } };
    await update({ publicWorksheetInfo: historyAllowed });
    assert.deepEqual(chunks, ['Qr']);
    assert.equal(historyRequests, 0, 'public filling outside WeChat is ineligible');
    await update({ publicWorksheetInfo: { ...historyAllowed, writeScope: 2 } });
    assert.deepEqual(chunks, ['Qr', './FilledRecord']);
    assert.equal(historyRequests, 1);
    assert.match(target.textContent, /我的填写1/);
    const historyButton = [...target.querySelectorAll('span')].find(node => node.textContent === '我的填写');
    assert.ok(historyButton);
    await React.act(async () => {
      historyButton.dispatchEvent(new browser.MouseEvent('click', { bubbles: true }));
    });
    assert.match(target.textContent, /Existing response/);
    await update({ status: 'COMPLETED', publicWorksheetInfo: area });
    assert.deepEqual(chunks, ['Qr', './FilledRecord', './NotFillStatus']);
    assert.match(target.textContent, /表单提交成功/);
    assert.match(target.textContent, /再填写一份/);

    chunks.length = 0;
    const multilingual = { ...area, appId: 'app', projectId: 'project' };
    await update({ publicWorksheetInfo: multilingual });
    assert.deepEqual(chunks, [], 'Without valid language cache the selector stays unloaded');
    Reflect.set(browser, 'appLangs-app', [null, { langCode: '' }, { langCode: 9 }]);
    await update({ publicWorksheetInfo: multilingual });
    assert.deepEqual(chunks, [], 'Malformed language records cannot enable the selector');
    Reflect.set(browser, 'appLangs-app', [{ langCode: 'en' }, { langCode: 'en' }]);
    await update({ publicWorksheetInfo: { ...multilingual, projectId: '' } });
    assert.deepEqual(chunks, [], 'The selector needs a project');
    query = { header: 'no' };
    await update({ publicWorksheetInfo: multilingual });
    assert.deepEqual(chunks, [], 'Hidden headers do not load the selector');
    query = {};
    await update({ publicWorksheetInfo: multilingual });
    assert.deepEqual(chunks, ['Languages']);
    assert.ok(target.querySelector('[data-icon=language]'));
    assert.equal(popupMounts, 0, 'Desktop rendering does not load mobile Popup');

    mobile = true;
    await update({ publicWorksheetInfo: multilingual });
    assert.deepEqual(chunks, ['Languages'], 'Unopened mobile selector does not load Popup');
    const clickIcon = async (name: string) => {
      const button = target.querySelector<typeof target>(`button[data-icon=${name}]`);
      assert.ok(button);
      await React.act(async () => button.click());
    };
    for (let round = 0; round < 2; round++) {
      await clickIcon('language');
      assert.ok(target.querySelector('[data-language-popup=true]'));
      assert.match(target.textContent, /English/);
      await clickIcon('close');
      assert.ok(target.querySelector('[data-language-popup=false]'));
      assert.equal(popupUnmounts, 0, 'Popup stays mounted so the close animation can finish');
    }
    assert.deepEqual(chunks, ['Languages', 'LanguagePopup']);
    assert.equal(popupMounts, 1);
    assert.equal(languageRequests, 1);
  } finally {
    await React.act(async () => root.unmount());
    for (const key of Object.keys(globals)) Reflect.deleteProperty(globalThis, key);
    await browser.happyDOM.close();
  }
});
