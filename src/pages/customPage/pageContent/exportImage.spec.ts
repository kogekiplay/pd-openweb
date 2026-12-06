import type { SpecHarness } from '../../../../scripts/spec-harness';

process.env['NODE_ENV'] = 'development';
const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { test }: typeof import('node:test') = require('node:test');
const React: typeof import('react') = require('react');
const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
const { Window }: typeof import('happy-dom') = require('happy-dom');
const harness: SpecHarness = require('../../../../scripts/spec-harness.ts');

function load(file: string, mocks: Record<string, unknown>, globals: Record<string, unknown> = {}) {
  const compiled = harness.transformFileSync(path.join(__dirname, file), {
    plugins: ['@babel/plugin-transform-dynamic-import', '@babel/plugin-transform-modules-commonjs'],
  });
  assert.ok(compiled?.code);
  const module = { exports: {} };
  new Function('module', 'exports', 'require', ...Object.keys(globals), compiled.code)(
    module,
    module.exports,
    (name: string) => {
      if (Object.hasOwn(mocks, name)) return mocks[name];
      if (['react', 'react/jsx-runtime', 'classnames', 'lodash', 'moment'].includes(name)) return require(name);
      return () => null;
    },
    ...Object.values(globals),
  );
  return module.exports;
}

test('font, reader and decoder terminal events release the export button and temporary link', async () => {
  const browser = new Window({ url: 'https://example.test/app/app/sheet' });
  const { document } = browser;
  const globals = { window: browser, location: browser.location, document, IS_REACT_ACT_ENVIRONMENT: true };
  Object.assign(globalThis, globals);
  const target = document.createElement('div');
  const content = document.createElement('div');
  content.className = 'customPageContent';
  document.body.append(target, content);
  const root = createRoot(target as unknown as HTMLElement);

  const links = new Set<FakeLink>();
  let link: FakeLink;
  let reader: FakeReader;
  let image: FakeImage;
  class FakeLink extends EventTarget {
    remove() {
      links.delete(this);
    }
  }
  class FakeReader extends EventTarget {
    result = 'data:image/png;base64,AAAA';
    readAsDataURL() {
      reader = this;
    }
  }
  class FakeImage extends EventTarget {
    width = 1;
    height = 1;
    set src(_value: string) {
      image = this;
    }
  }
  const blob = new Blob(['example'], { type: 'image/png' });
  const failures: Error[] = [];
  const saves: Blob[] = [];
  const exportImage = load(
    '../exportImage.ts',
    {
      'dom-to-image': { toBlob: async () => blob },
      'statistics/Charts/reportTypes': { reportTypes: { CountryLayer: 'country', WorldMap: 'world' } },
      'src/common/theme/chartTheme': {
        isChartDarkMode: () => false,
        resolveChartThemeTokens: () => ({ surfaceColor: '#f5f5f5', textSecondary: '#757575' }),
      },
    },
    {
      document: {
        head: {
          appendChild(node: FakeLink) {
            link = node;
            links.add(node);
          },
        },
        createElement: (tag: string) =>
          tag === 'link'
            ? new FakeLink()
            : {
                getContext: () => ({ drawImage() {}, fillText() {} }),
                toBlob: (done: (blob: Blob) => void) => done(blob),
              },
        querySelector: (selector: string) => document.querySelector(selector),
      },
      HTMLElement: browser.HTMLElement,
      FileReader: FakeReader,
      Image: FakeImage,
      _l: (value: string) => value,
    },
  );
  const { default: Header } = load(
    'CustomPageHeader.tsx',
    {
      'ming-ui': { Icon: () => null, LoadDiv: () => React.createElement('span', { 'data-export-loading': true }) },
      'ming-ui/antd-components': { Tooltip: ({ children }: { children: import('react').ReactNode }) => children },
      'worksheet/redux/actions/util': { canEditData: () => false },
      'src/pages/customPage/util': { replaceColor: (config: object) => config },
      'src/pages/customPage/components/ConfigSideWrap/bgStyle': { hasCustomPageBackground: () => false },
      'src/utils/app': { getTranslateInfo: () => ({}) },
      'file-saver': { saveAs: (saved: Blob) => saves.push(saved) },
      'src/pages/customPage/exportImage': exportImage,
    },
    {
      _l: (value: string) => value,
      md: { global: { Account: {} } },
      console: { log: (error: Error) => failures.push(error) },
    },
  ) as { default: import('react').ComponentType<Record<string, unknown>> };

  const begin = async () => {
    const button = target.querySelector('[data-event="savePic"]');
    assert.ok(button);
    await React.act(async () => {
      button.dispatchEvent(new browser.MouseEvent('click', { bubbles: true }));
    });
    assert.equal(links.size, 1);
    assert.ok(target.querySelector('[data-export-loading]'));
    assert.equal(target.querySelector('[data-event="savePic"]'), null);
  };
  const fire = (node: EventTarget, type: string) =>
    React.act(async () => {
      node.dispatchEvent(new Event(type));
    });
  const assertDone = () => {
    assert.equal(links.size, 0);
    assert.equal(target.querySelector('[data-export-loading]'), null);
    assert.ok(target.querySelector('[data-event="savePic"]'));
  };

  try {
    await React.act(async () =>
      root.render(
        React.createElement(Header, {
          currentSheet: { workSheetName: 'Export' },
          updatePageInfo() {},
          apk: { appName: 'App' },
          appPkg: {},
          config: { headerVisible: true, downloadVisible: true },
        }),
      ),
    );
    for (const terminal of ['error', 'abort']) {
      await begin();
      await fire(link, terminal);
      assertDone();

      await begin();
      await fire(link, 'load');
      await fire(reader, terminal);
      assertDone();

      await begin();
      await fire(link, 'load');
      await fire(reader, 'load');
      await fire(image, terminal);
      assertDone();
    }
    assert.deepEqual(
      failures.map(error => error.message),
      [
        'Could not load export fonts',
        'Could not read the export image',
        'Could not decode the export image',
        'Could not load export fonts',
        'Could not read the export image',
        'Could not decode the export image',
      ],
    );
    assert.deepEqual(saves, []);

    await begin();
    await fire(link, 'load');
    await fire(reader, 'load');
    await fire(image, 'load');
    assertDone();
    assert.deepEqual(saves, [blob]);

    content.remove();
    await begin();
    await fire(link, 'load');
    assertDone();
    assert.deepEqual(saves, [blob]);
  } finally {
    await React.act(async () => root.unmount());
    for (const key of Object.keys(globals)) Reflect.deleteProperty(globalThis, key);
    await browser.happyDOM.close();
  }
});
