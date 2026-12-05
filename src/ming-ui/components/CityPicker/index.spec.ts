process.env['NODE_ENV'] = 'development';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const React: typeof import('react') = require('react');
const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
const { Window }: typeof import('happy-dom') = require('happy-dom');
const { transformFileSync }: import('../../../../scripts/spec-harness.ts').SpecHarness = require('../../../../scripts/spec-harness.ts');
const code = transformFileSync(`${__dirname}/index.tsx`)?.code;
const mobileCode = transformFileSync(`${__dirname}/MobileCityPciker.tsx`)?.code;
assert.ok(code && mobileCode);

const browser = new Window();
Reflect.set(globalThis, 'window', browser);
Reflect.set(globalThis, 'document', browser.document);
Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', true);
type Children = { children?: import('react').ReactNode };

function setup(isMobile: boolean) {
  const loads: string[] = [];
  const requests: object[] = [];
  const Trigger = ({ children, popup, popupVisible, onPopupVisibleChange }: Children & {
    popup: import('react').ReactNode; popupVisible: boolean; onPopupVisibleChange: (open: boolean) => void;
  }) => React.createElement('div', { onClick: () => onPopupVisibleChange(!popupVisible) }, children, popupVisible && popup);
  const PopupWrapper = ({ visible, children }: Children & { visible: boolean }) =>
    visible && React.createElement('div', { id: 'mobile-panel' }, children);
  const Empty = () => null;
  const localRequire = (request: string) => {
    if (request === '@rc-component/trigger') return Trigger;
    if (request === 'ming-ui') return { Icon: Empty, LoadDiv: Empty, MobileSearch: Empty, PopupWrapper, Radio: Empty };
    if (request === 'src/api/fixedData') return {
      getCitysByParentID(params: object) {
        requests.push(params);
        return Promise.resolve({ citys: [] });
      },
    };
    if (request === 'src/pages/widgetConfig/config/setting') return { COMMON_DEFAULT_COUNTRY: [] };
    if (request === 'src/utils/common') return { browserIsMobile: () => isMobile };
    if (request.endsWith('.less') || request.endsWith('.css')) return {};
    return require(request);
  };
  const mobile = { exports: {} };
  new Function('exports', 'require', '_l', mobileCode!)(mobile.exports, localRequire, (v: string) => v);
  const target = { exports: {} };
  new Function('exports', 'require', 'load', '_l', 'getCurrentLangCode', code!.replace(/\bimport\(/g, 'load('))(
    target.exports, localRequire, (request: string) => {
      loads.push(request);
      return Promise.resolve(request.endsWith('MobileCityPciker') ? mobile.exports : {
        default: () => React.createElement('div', { id: 'desktop-panel' }),
      });
    }, (v: string) => v, () => 'zh-CN',
  );
  const Picker = (target.exports as { default: import('react').ComponentType<{ defaultValue: string }> }).default;
  return { Picker, loads, requests };
}

for (const mobile of [false, true]) {
  test(`${mobile ? 'mobile' : 'desktop'} city chooser opens from the first click and retains the focused input`, async () => {
    const s = setup(mobile);
    const container = browser.document.createElement('div');
    browser.document.body.appendChild(container);
    const root = createRoot(container as unknown as HTMLElement);
    await React.act(async () => root.render(React.createElement(s.Picker, { defaultValue: '上海' })));
    const input = container.querySelector('input')!;
    assert.equal(input.value, '上海');
    assert.deepEqual(s.loads, []);
    assert.deepEqual(s.requests, []);
    input.focus();
    await React.act(async () => input.click());
    assert.deepEqual(s.loads, [mobile ? './MobileCityPciker' : './DesktopCityPickerPanel']);
    assert.ok(container.querySelector(mobile ? '#mobile-panel' : '#desktop-panel'));
    assert.equal(s.requests.length, 1);
    assert.equal(container.querySelector('input'), input);
    assert.equal(browser.document.activeElement, input);
    await React.act(async () => root.unmount());
    container.remove();
  });
}
