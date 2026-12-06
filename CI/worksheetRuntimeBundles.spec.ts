import type { ComponentType, ReactNode } from 'react';
import type { HTMLElement as FixtureElement, HTMLDivElement } from 'happy-dom';
import type { Configuration, Stats, WebpackPluginInstance } from 'webpack';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const fs: typeof import('node:fs') = require('node:fs');
const path: typeof import('node:path') = require('node:path');
const os: typeof import('node:os') = require('node:os');
const vm: typeof import('node:vm') = require('node:vm');
const { test }: typeof import('node:test') = require('node:test');
const webpack: typeof import('webpack') = require('webpack');
const { transformFileSync }: import('../scripts/spec-harness').SpecHarness = require('../scripts/spec-harness.ts');

process.env['NODE_ENV'] = 'development';
const React: typeof import('react') = require('react');
const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
const { Window }: typeof import('happy-dom') = require('happy-dom');
process.env['NODE_ENV'] = 'production';
const makeConfig: (kind?: string) => Configuration = require('./webpack.config.ts');

const worksheet = 'src/pages/worksheet';
const gantt = `${worksheet}/views/GunterView/Chart/components/TimeBlock/RecordBlock.tsx`;
const recordInfo = `${worksheet}/common/recordInfo/RecordInfoWrapper.tsx`;
const read = (file: string) => fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8');

function compile<T>(filename: string, imports: (name: string) => unknown): T {
  const code = transformFileSync(filename, {
    parserOpts: { createImportExpressions: false },
    plugins: ['babel-plugin-dynamic-import-node', '@babel/plugin-transform-modules-commonjs'],
  })?.code;
  assert.ok(code);
  const exports = {} as { default: T };
  new Function('exports', 'require', '_l', 'safeParse', code)(
    exports,
    imports,
    (text: string) => text,
    (text?: string) => (text ? JSON.parse(text) : []),
  );
  return exports.default;
}

const retryable = compile('src/utils/retryableComponent.tsx', require);
const passthrough = (component: unknown) => component;
const connect = () => passthrough;
const icon = () => null;
const loadDiv = () => React.createElement('i', { 'data-loading': true });

async function withRoot(run: (root: import('react-dom/client').Root, target: HTMLDivElement) => Promise<void>) {
  const window = new Window();
  Object.assign(globalThis, { window, document: window.document, IS_REACT_ACT_ENVIRONMENT: true });
  const target = window.document.createElement('div');
  const root = createRoot(target as unknown as Parameters<typeof createRoot>[0]);
  try {
    await run(root, target);
  } finally {
    await React.act(async () => root.unmount());
    await window.happyDOM.close();
  }
}

test('Gantt retains the mobile task bar and fetches the desktop card at first open with retry', async () => {
  await withRoot(async (root, target) => {
    let attempts = 0;
    let clicks = 0;
    let toggle: (open: boolean) => void = () => {};
    const Popover = ({
      content,
      children,
      onOpenChange,
    }: {
      content?: ReactNode;
      children: ReactNode;
      onOpenChange: (open: boolean) => void;
    }) => {
      toggle = onOpenChange;
      return React.createElement(React.Fragment, null, children, content);
    };
    const options = {
      row: { rowid: 'row', title: 'Astra row', color: 'red', originalStartTime: '2026-01-01' },
      base: { appId: 'app', viewId: 'view' },
      style: { width: 120, left: 40, top: 10 },
      controls: [{ attribute: 1, controlId: 'title' }],
      viewConfig: { startId: 'start', endId: 'end' },
      worksheetInfo: {},
      views: [{ viewId: 'view', showControls: ['title'] }],
      scrollController: { root: null },
      disable: true,
      onClick: () => {
        clicks += 1;
      },
    };
    const block = (mobile: boolean) =>
      compile<ComponentType<typeof options>>(gantt, name => {
        if (name === 'src/utils/retryableComponent') return retryable;
        if (name.endsWith('/EditableCard')) {
          if (++attempts === 1) throw new Error('offline');
          return ({ data }: { data: { rawRow: { title: string } } }) =>
            React.createElement('output', null, data.rawRow.title);
        }
        if (name === 'antd') return { Popover };
        if (name === 'ming-ui') return { Icon: icon };
        if (name === 'react-redux') return { ...require('react-redux'), connect };
        if (name.endsWith('/scrollContext')) return { withGunterScroll: passthrough };
        if (name === 'src/utils/common') return { browserIsMobile: () => mobile };
        if (name === 'src/utils/control')
          return {
            renderText: ({ value }: { value: string }) => value,
            sortControlByIds: passthrough,
          };
        if (name === 'src/utils/record') return { getRecordColorConfig: () => ({}) };
        if (['react', 'react/jsx-runtime', 'lodash', 'classnames', 'moment', 'redux'].includes(name))
          return require(name);
        return {};
      });
    const Mobile = block(true);
    await React.act(async () => root.render(React.createElement(Mobile, options)));
    const bar = target.querySelector<FixtureElement>('.recordBlock');
    assert.ok(bar);
    assert.equal(bar.textContent, 'Astra row');
    assert.equal(bar.style.left, '40px');
    assert.equal(bar.style.width, '120px');
    bar.click();
    assert.equal(clicks, 1);
    assert.equal(attempts, 0);

    const Desktop = block(false);
    await React.act(async () => root.render(React.createElement(Desktop, options)));
    assert.equal(attempts, 0);
    await React.act(async () => toggle(true));
    assert.equal(attempts, 1);
    await React.act(async () => {
      target.querySelector('button')?.click();
    });
    assert.equal(attempts, 2);
    assert.equal(target.querySelector('output')?.textContent, 'Astra row');
    await React.act(async () => toggle(false));
    assert.equal(target.querySelector('output'), null);
  });
});

test('record details defer the body until shown and forward cancellation to the mounted instance', async () => {
  await withRoot(async (root, target) => {
    let loads = 0;
    let cancelRecord = 0;
    let dismiss = 0;
    class Instance extends React.Component<{ width?: number }> {
      handleCancel() {
        cancelRecord += 1;
      }
      override render() {
        return React.createElement('output', null, this.props.width);
      }
    }
    const Modal = ({ children }: { children: ReactNode }) => React.createElement('section', null, children);
    const AutoSize = (Child: typeof Instance) =>
      React.forwardRef(function Sized(_, ref) {
        const child = React.useRef<Instance>(null);
        React.useImperativeHandle(ref, () => ({
          get table() {
            return child.current;
          },
        }));
        return React.createElement(Child, { ref: child, width: 390 });
      });
    interface WrapperProps {
      visible?: boolean;
      notDialog?: boolean;
      sheetSwitchPermit: number[];
      hideRecordInfo: () => void;
    }
    interface WrapperInstance extends React.Component<WrapperProps> {
      handleCancel: (event: { stopPropagation: () => void }) => void;
    }
    const Wrapper = compile<new (props: WrapperProps) => WrapperInstance>(recordInfo, name => {
      if (name === 'src/utils/retryableComponent') return retryable;
      if (name === './RecordInfo') {
        if (++loads === 1) throw new Error('offline');
        return Instance;
      }
      if (name === 'ming-ui/components/AutoSize') return AutoSize;
      if (name === 'ming-ui') return { Modal, LoadDiv: loadDiv };
      if (name === '../../constants/enum') return { RECORD_INFO_FROM: { WORKFLOW: 2 } };
      if (['react', 'react/jsx-runtime', 'lodash', 'classnames', 'prop-types'].includes(name)) return require(name);
      return {};
    });
    const ref = React.createRef<WrapperInstance>();
    const render = (visible: boolean, notDialog = false) =>
      React.act(async () =>
        root.render(
          React.createElement(Wrapper, {
            visible,
            notDialog,
            sheetSwitchPermit: [1],
            hideRecordInfo: () => {
              dismiss += 1;
            },
            ref,
          }),
        ),
      );
    const cancel = () => ref.current?.handleCancel({ stopPropagation() {} });
    await render(false);
    assert.equal(loads, 0);
    await render(true);
    assert.equal(loads, 1);
    cancel();
    assert.equal(dismiss, 1);
    await React.act(async () => {
      target.querySelector('button')?.click();
    });
    assert.equal(loads, 2);
    cancel();
    assert.equal(cancelRecord, 1);
    await render(false, true);
    assert.equal(target.querySelector('output')?.textContent, '390');
    cancel();
    assert.equal(cancelRecord, 2);
    assert.equal(loads, 2);
  });
});

test('worksheet, custom-button, cell and H5 entries keep their interaction imports asynchronous', () => {
  assert.match(
    read(`${worksheet}/common/CreateCustomBtn/index.ts`),
    /retryableComponent\(\(\) => import\('\.\/CreateCustomBtn'\)/,
  );
  const sheet = read(`${worksheet}/views/SheetView.tsx`);
  assert.match(sheet, /recordInfoVisible && \([\s\S]*?<RecordInfo/);
  assert.match(sheet, /onBatchSetColumns=\{\(\) => \{[\s\S]*?import\('[^']+BatchSet'\)/);
  assert.match(sheet, /import \{ openMingoCreateRecord \} from '[^']+CreateRecordBot\/config'/);
  const cells = read(`${worksheet}/components/CellControls/index.tsx`);
  for (const name of [
    'Area',
    'Attachments',
    'BarCode',
    'Cascader',
    'Department',
    'Location',
    'MobilePhone',
    'OrgRole',
    'RelateRecord',
    'RelationSearch',
    'RichText',
    'Signature',
    'User',
  ]) {
    assert.match(cells, new RegExp(`import\\('\\./${name}'\\)`));
    assert.doesNotMatch(cells, new RegExp(`^import ${name} from`, 'm'));
  }
  const custom = read('src/pages/Mobile/CustomPage/index.tsx');
  assert.match(custom, /from 'react-grid-layout\/core'/);
  assert.match(custom, /lazy\(\(\) => import\('react-grid-layout\/legacy'\)\)/);
  assert.match(custom, /lazy\(\(\) => import\('\.\/WidgetDisplay'\)\)/);
  assert.match(custom, /pageComponents\.length\s*\? this\.renderContent\(\)/);
  assert.match(read(`${worksheet}/common/WidgetView/index.ts`), /import omitBy from 'lodash\/omitBy'/);
});

test('fixtures exercise the six entry roles with one registration per factory and hashed desktop chunks', async () => {
  const directory = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'worksheet-runtime-')));
  const desktop = makeConfig();
  const mobile = makeConfig('singleExtractModules');
  const groups = mobile.optimization?.splitChunks;
  assert.ok(groups && groups.cacheGroups?.['embedLangConfig']);
  const selected = [
    mobile.plugins?.find(plugin => plugin?.constructor.name === 'ShareFactoryChunks'),
    mobile.plugins?.find(plugin => plugin && String(plugin.apply).includes('RecheckAvailableModulesAfterSplitChunks')),
  ];
  assert.ok(selected.every(Boolean));
  const names = [
    'index-a',
    'mobile-b',
    'publicworksheet-c',
    'viewembed-d',
    'mobileGunter-e',
    'nativeEmbedCustomWidget-f',
  ];
  const routes = ['app-home', 'process', 'records', 'record', 'custom-page'];
  const fixtures: Record<string, string> = {
    'src/common/langConfig.ts': 'export const locale = { code: "en" };',
    'globals.js': 'import { locale } from "./src/common/langConfig.ts"; globalThis.bootLocale = locale.code;',
    'row.js': 'export const row = { title: "Astra row" };',
    'markdown.js': 'export const markdown = "markdown";',
    'image.js': 'export const image = { html: "<img>" };',
    'iframe.js': 'export const widget = { title: "Astra widget ready" };',
  };
  for (const route of routes) fixtures[`${route}.js`] = 'export { row } from "./row";';
  fixtures['custom-page.js'] += '\nexport const widgets = () => import("./image");';
  for (const name of names) {
    fixtures[`${name}.js`] =
      name === 'mobile-b'
        ? "export { row } from './row';\n" +
          routes
            .map(
              (route, i) => `export const route${i} = () => import(/* webpackChunkName: "${route}" */ './${route}');`,
            )
            .join('\n')
        : `export { row } from './row';${name === 'nativeEmbedCustomWidget-f' ? "export const widget = () => import('./iframe');" : ''}`;
    if (['viewembed-d', 'mobileGunter-e', 'nativeEmbedCustomWidget-f'].includes(name)) {
      fixtures[`${name}.js`] += '\nexport { locale } from "./src/common/langConfig.ts";';
    }
  }
  fixtures['index-a.js'] +=
    '\nexport const help = () => import(/* webpackChunkName: "shared-markdown" */ "./markdown");';
  try {
    for (const [name, source] of Object.entries(fixtures)) {
      const file = path.join(directory, name);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, source);
    }
    const compiler = webpack({
      context: directory,
      mode: 'production',
      entry: Object.fromEntries(['globals', ...names].map(name => [name, `./${name}.js`])),
      output: {
        ...desktop.output,
        path: path.join(directory, 'dist'),
        chunkLoadingGlobal: 'wave16Fixture',
        publicPath: '',
        library: { type: 'var', name: 'fixture' },
      },
      optimization: {
        concatenateModules: false,
        runtimeChunk: 'single',
        removeAvailableModules: true,
        splitChunks: {
          cacheGroups: {
            embedLangConfig: groups.cacheGroups['embedLangConfig'],
            default: false,
            defaultVendors: false,
          },
        },
      },
      plugins: selected as WebpackPluginInstance[],
    });
    assert.ok(compiler);
    try {
      const stats = await new Promise<Stats>((resolve, reject) =>
        compiler.run((error, result) => {
          if (error || !result) reject(error ?? new Error('missing stats'));
          else resolve(result);
        }),
      );
      assert.equal(stats.hasErrors(), false, stats.toString({ all: false, errors: true }));
      const { entrypoints, namedChunks } = stats.compilation;
      assert.deepEqual([...entrypoints.keys()], ['globals', ...names]);
      for (const route of routes) {
        const chunk = namedChunks.get(route);
        assert.ok(chunk);
        for (const file of chunk.files) {
          assert.match(file, /^\d+\.[0-9a-f]{8}\.chunk\.js$/);
        }
      }
      const languageChunk = namedChunks.get('embed-lang-config');
      assert.ok(languageChunk, stats.toString({ all: false, chunks: true, chunkModules: true, modules: true }));
      const lang = [...languageChunk.files];
      assert.ok(lang.every(file => entrypoints.get('globals')?.getFiles().includes(file)));
      for (const name of names.slice(3))
        assert.ok(lang.every(file => entrypoints.get(name)?.getFiles().includes(file)));
      for (const name of names.slice(0, 3))
        assert.ok(lang.every(file => !entrypoints.get(name)?.getFiles().includes(file)));
      assert.match([...namedChunks.get('shared-markdown')!.files][0]!, /^shared-markdown\.[0-9a-f]{8}\.chunk\.js$/);
      type Fixture = {
        row: { title: string };
        route0: () => Promise<Fixture>;
        route1: () => Promise<Fixture>;
        route2: () => Promise<Fixture>;
        route3: () => Promise<Fixture>;
        route4: () => Promise<Fixture & { widgets: () => Promise<{ image: { html: string } }> }>;
        widget: () => Promise<{ widget: { title: string } }>;
      };
      function visit(name: string) {
        const assets = new Set<string>();
        const registrations = new Map<string, string>();
        type Script = { src: string; setAttribute(): void; onload?: () => void };
        let registering = '';
        const chunkQueue: Array<[unknown, Record<string, unknown>]> = [];
        chunkQueue.push = (...chunks) => {
          for (const [, factories] of chunks) {
            for (const id of Object.keys(factories)) {
              assert.equal(
                registrations.get(id),
                undefined,
                `${name}: factory ${id} registered by ${registering} twice`,
              );
              registrations.set(id, registering);
            }
          }
          return Array.prototype.push.apply(chunkQueue, chunks);
        };
        const context = vm.createContext({
          self: { wave16Fixture: chunkQueue },
          document: {
            createElement: () => ({ src: '', setAttribute() {} }),
            getElementsByTagName: () => [],
            head: {
              appendChild: (script: Script) => {
                load(script.src);
                script.onload?.();
              },
            },
          },
          setTimeout,
          clearTimeout,
        });
        function load(file: string) {
          if (assets.has(file)) return;
          assets.add(file);
          registering = file;
          vm.runInContext(fs.readFileSync(path.join(directory, 'dist', file), 'utf8'), context);
        }
        for (const entry of ['globals', name]) {
          for (const file of entrypoints.get(entry)!.getFiles()) load(file);
        }
        assert.equal(context['bootLocale'], 'en');
        assert.ok(registrations.size > 0, name);
        return { assets, fixture: context['fixture'] as Fixture };
      }
      for (const name of names) assert.equal(visit(name).fixture.row.title, 'Astra row');
      const native = visit('nativeEmbedCustomWidget-f');
      assert.equal((await native.fixture.widget()).widget.title, 'Astra widget ready');
      for (const withImage of [false, true]) {
        const { assets, fixture } = visit('mobile-b');
        for (const route of [fixture.route0, fixture.route1, fixture.route2, fixture.route3]) {
          assert.equal((await route()).row.title, 'Astra row');
        }
        const page = await fixture.route4();
        assert.equal(page.row.title, 'Astra row');
        assert.ok([...assets].every(file => !file.startsWith('shared-markdown.')));
        const count = assets.size;
        if (withImage) {
          assert.equal((await page.widgets()).image.html, '<img>');
          assert.equal(assets.size, count + 1);
        }
      }
    } finally {
      await new Promise<void>((resolve, reject) => compiler.close(error => (error ? reject(error) : resolve())));
    }
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});
