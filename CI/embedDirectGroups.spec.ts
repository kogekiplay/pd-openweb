import type { ComponentType, ReactNode } from 'react';
import type { HTMLElement as FixtureElement } from 'happy-dom';
import type { Configuration, EntryObject, Stats } from 'webpack';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const fs: typeof import('node:fs') = require('node:fs');
const os: typeof import('node:os') = require('node:os');
const path: typeof import('node:path') = require('node:path');
const vm: typeof import('node:vm') = require('node:vm');
const { test }: typeof import('node:test') = require('node:test');
const webpack: typeof import('webpack') = require('webpack');
const { transformFileSync }: import('../scripts/spec-harness').SpecHarness = require('../scripts/spec-harness.ts');
const { getEntryFromHtml, getEntryName } = require('./utils.ts');

process.env['NODE_ENV'] = 'development';
const React: typeof import('react') = require('react');
const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
const { Window }: typeof import('happy-dom') = require('happy-dom');
process.env['NODE_ENV'] = 'production';
const makeConfig: (kind: string, entries: Record<string, string>) => Configuration = require('./webpack.config.ts');

const embedBranches = {
  viewembed: ['viewembed-desktop-view', 'viewembed-mobile-view'],
  mobileGunter: ['mobile-gunter-view'],
  nativeEmbedCustomWidget: ['native-embed-widget-container'],
};

test('HTML bootstrap and each direct embed branch emit one factory per module', async () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'embed-direct-groups-'));
  const entries: Record<string, string> = {};
  const branches = new Map<string, string[]>();
  try {
    for (const [embed, groups] of Object.entries(embedBranches)) {
      const template = `${embed}.html`;
      const entryName = getEntryName(getEntryFromHtml(template, 'singleExtractModules').src, template);
      const source = `./${embed}.js`;
      entries[entryName] = source;
      branches.set(entryName, groups);
      fs.writeFileSync(
        path.join(directory, source),
        groups
          .map(
            group =>
              `globalThis[${JSON.stringify(group)}] = () => import(/* webpackChunkName: '${group}' */ './${group}');`,
          )
          .join('\n'),
      );
      for (const group of groups) {
        fs.writeFileSync(path.join(directory, `${group}.js`), `globalThis.opened = require('./shared') + '${group}';`);
      }
    }
    fs.writeFileSync(path.join(directory, 'globals.js'), `globalThis.globals = require('./shared');`);
    fs.writeFileSync(path.join(directory, 'shared.js'), `module.exports = 'globals:';`);
    const production = makeConfig('singleExtractModules', entries);
    assert.equal(production.optimization?.mangleExports, 'size');
    const dependencies = production.entry as EntryObject;
    const entry: EntryObject = { globals: './globals.js' };
    for (const [name, source] of Object.entries(entries)) {
      assert.deepEqual(dependencies[name], { import: source, dependOn: 'globals' });
      entry[name] = dependencies[name];
    }
    const compiler = webpack({
      context: directory,
      mode: 'production',
      entry,
      output: { path: directory, filename: '[name].entry.js', chunkLoadingGlobal: 'webpackChunkEmbedFixture' },
      optimization: {
        mangleExports: production.optimization.mangleExports,
        removeAvailableModules: production.optimization.removeAvailableModules,
        runtimeChunk: 'single',
        splitChunks: false,
        concatenateModules: false,
        minimize: false,
      },
    });
    const stats = await new Promise<Stats>((resolve, reject) => {
      compiler.run((error, result) =>
        compiler.close(closeError => {
          if (error || closeError || !result) reject(error ?? closeError ?? new Error('Missing Webpack stats'));
          else resolve(result);
        }),
      );
    });
    assert.equal(stats.hasErrors(), false, stats.toString({ all: false, errors: true }));
    const { entrypoints, namedChunkGroups, chunkGraph } = stats.compilation;
    const globals = entrypoints.get('globals');
    assert.ok(globals);
    const shared = [...stats.compilation.modules].find(module => module.nameForCondition()?.endsWith('/shared.js'));
    assert.ok(shared);
    const sharedId = String(chunkGraph.getModuleId(shared));
    for (const [entryName, groupNames] of branches) {
      const embed = entrypoints.get(entryName);
      assert.ok(embed);
      assert.deepEqual([...embed.parentsIterable], [globals]);
      for (const groupName of groupNames) {
        const direct = namedChunkGroups.get(groupName);
        assert.ok(direct, groupName);
        // The published HTML injects globals and the entry's JS, and only the CSS of the core style entry.
        const files = new Set([...globals.getFiles(), ...embed.getFiles(), ...direct.getFiles()]);
        const seen = new Set<string>();
        for (const file of files) {
          if (!file.endsWith('.js') || file.startsWith('runtime.')) continue;
          const registrations: [unknown, Record<string, unknown>][] = [];
          vm.runInNewContext(fs.readFileSync(path.join(directory, file), 'utf8'), {
            self: { webpackChunkEmbedFixture: registrations },
          });
          for (const [, factories] of registrations)
            for (const id of Object.keys(factories)) {
              assert.ok(!seen.has(id), `${groupName} repeats factory ${id} in ${file}`);
              seen.add(id);
            }
        }
        assert.ok(seen.has(sharedId), groupName);
        assert.ok(seen.size >= 4, groupName);
      }
    }
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

const worksheet = 'src/pages/worksheet/common';
const dependencies = new Set(['react', 'react/jsx-runtime', 'prop-types', 'classnames', 'lodash', 'redux']);
const translate = (text: string) => text;
const noop = () => {};
const passthrough = ({ children }: { children?: ReactNode }) => children;
const styled = new Proxy(() => () => passthrough, { get: () => () => passthrough });

function compile<T>(file: string, imports: (name: string) => unknown): T {
  const code = transformFileSync(file, {
    parserOpts: { createImportExpressions: false },
    plugins: ['babel-plugin-dynamic-import-node', '@babel/plugin-transform-modules-commonjs'],
  })?.code;
  assert.ok(code);
  const exports = {} as { default: T };
  new Function('exports', 'require', '_l', 'md', code)(exports, imports, translate, { global: { Account: {} } });
  return exports.default;
}

const retryable = compile('src/utils/retryableComponent.tsx', require);
const button = (name: string, onClick: () => void) =>
  React.createElement('button', { 'data-action': name, onClick }, name);

type TestRoot = {
  root: import('react-dom/client').Root;
  target: FixtureElement;
  click: (selector: string) => Promise<void>;
};
async function withRoot(run: (fixture: TestRoot) => Promise<void>) {
  const window = new Window();
  Object.assign(globalThis, { window, document: window.document, IS_REACT_ACT_ENVIRONMENT: true });
  const target = window.document.createElement('div');
  const root = createRoot(target as unknown as Parameters<typeof createRoot>[0]);
  const click = async (selector: string) => {
    const element = target.querySelector<FixtureElement>(selector);
    assert.ok(element, selector);
    await React.act(async () => element.click());
  };
  try {
    await run({ root, target, click });
  } finally {
    await React.act(async () => root.unmount());
    await window.happyDOM.close();
  }
}

test('ViewControl lazily opens, retries, and closes each configuration surface', async () => {
  type Surface = { onClose: () => void };
  const calls = new Map<string, number>();
  const scope = (key: string, Component: ComponentType) => {
    const count = (calls.get(key) ?? 0) + 1;
    calls.set(key, count);
    if (count === 1) throw new Error('fixture offline');
    return Component;
  };
  type ViewSurface = Surface & {
    onShowCreateCustomBtn: (visible: boolean, isEdit: boolean, btnId: string, isListOption: boolean) => void;
    setFastFilter: (visible: boolean, controlId: string) => void;
  };
  const View = compile<ComponentType<Record<string, unknown>>>(`${worksheet}/Sheet/ViewControl.tsx`, name => {
    if (name === 'src/utils/retryableComponent') return retryable;
    if (name === 'styled-components') return { __esModule: true, default: styled };
    if (name === 'react-redux') return { connect: () => (Component: ComponentType) => Component };
    if (name === 'worksheet/components/ViewItems') {
      return (props: { onViewConfigVisible: () => void }) => button('open-config', props.onViewConfigVisible);
    }
    if (name === 'worksheet/common/ViewConfig')
      return scope('view', ((props: ViewSurface) =>
        React.createElement(
          React.Fragment,
          null,
          button('close-config', props.onClose),
          button('open-custom', () => props.onShowCreateCustomBtn(true, true, 'btn', false)),
          button('open-fast', () => props.setFastFilter(true, 'filter')),
        )) as ComponentType);
    if (name === 'worksheet/common/CreateCustomBtn')
      return scope('button', ((props: Surface & { btnId: string }) => {
        assert.equal(props.btnId, 'btn');
        return button('close-custom', props.onClose);
      }) as ComponentType);
    if (name.endsWith('/fastFilter/Edit'))
      return scope('filter', ((props: Surface & { activeFastFilterId: string }) => {
        assert.equal(props.activeFastFilterId, 'filter');
        return button('close-fast', props.onClose);
      }) as ComponentType);
    if (name === 'ming-ui') return { Icon: () => null };
    if (name === 'ming-ui/antd-components') return { Tooltip: passthrough };
    if (name === 'src/pages/FormSet/config.js') return { permitList: {} };
    if (name === 'src/pages/FormSet/util.js') return { isOpenPermit: () => false };
    if (name.endsWith('/constants/enum')) return { APP_ROLE_TYPE: {}, VIEW_DISPLAY_TYPE: {} };
    if (name === 'worksheet/redux/actions/util') return { canEditData: () => false };
    return dependencies.has(name) ? require(name) : {};
  });
  let refreshes = 0;
  const Fixture = () => {
    const [viewConfigVisible, setViewConfigVisible] = React.useState(false);
    return React.createElement(View, {
      viewConfigVisible,
      setViewConfigVisible,
      isCharge: true,
      viewId: 'view',
      view: { viewType: 0 },
      worksheetInfo: { worksheetId: 'sheet' },
      controls: [],
      sheetSwitchPermit: [],
      sheetViewData: {},
      sheetFetchParams: {},
      sheetViewConfig: {},
      sheetButtons: [],
      fireWhenViewLoaded: noop,
      refreshSheet: () => {
        refreshes += 1;
      },
    });
  };
  await withRoot(async ({ root, target, click }) => {
    const action = (name: string) => click(`[data-action="${name}"]`);
    await React.act(async () => root.render(React.createElement(Fixture)));
    assert.equal(calls.size, 0);
    await action('open-config');
    assert.deepEqual([...calls], [['view', 1]]);
    await click('[role=alert] button:first-child');
    await action('open-custom');
    await click('[role=alert] button:last-child');
    await action('open-custom');
    await action('close-custom');
    await action('open-custom');
    await action('close-custom');
    await action('open-fast');
    await click('[role=alert] button:first-child');
    await action('close-fast');
    await action('open-fast');
    await action('close-fast');
    await action('close-config');
    assert.ok(!target.querySelector('[data-action="close-config"]'));
    await action('open-config');
    assert.ok(target.querySelector('[data-action="close-config"]'));
    assert.deepEqual(
      [...calls],
      [
        ['view', 2],
        ['button', 2],
        ['filter', 2],
      ],
    );
    assert.equal(refreshes, 2);
  });
});

test('record custom buttons defer the fill dialog and forward its callbacks and metadata', async () => {
  type FillProps = Record<string, unknown> & { hideDialog: () => void };
  type FillInstance = InstanceType<typeof React.Component> & {
    activeBtn: object;
    fillRecordId: string;
    btnRelateWorksheetId: string;
    fillRecordProps: object;
    fillRecordControls: unknown;
    setStateFn: (state: object) => void;
  };
  let attempts = 0;
  let fillProps: FillProps | undefined;
  let confirmed = 0;
  const active: boolean[] = [];
  const extra = () => 'mapped';
  const Buttons = compile<typeof React.Component>(`${worksheet}/recordInfo/RecordForm/CustomButtons.tsx`, name => {
    if (name === 'src/utils/retryableComponent') return retryable;
    if (name === 'styled-components') return { __esModule: true, default: styled };
    if (name === 'src/utils/common') return { emitter: { on: noop, off: noop } };
    if (name === '../FillRecordControls') {
      if (++attempts === 1) throw new Error('fixture offline');
      return (props: FillProps) => {
        fillProps = props;
        return button('close-fill', props.hideDialog);
      };
    }
    return dependencies.has(name) ? require(name) : {};
  });
  await withRoot(async ({ root, target, click }) => {
    const ref = React.createRef<FillInstance>();
    const props = {
      ref,
      buttons: [],
      viewId: 'view',
      appId: 'app',
      projectId: 'project',
      workId: 'work',
      instanceId: 'instance',
      triggerCallback: () => {
        confirmed += 1;
      },
      setCustomButtonActive: (visible: boolean) => active.push(visible),
    };
    await React.act(async () => root.render(React.createElement(Buttons, props)));
    assert.equal(attempts, 0);
    const instance = ref.current;
    assert.ok(instance);
    const writeControls = [{ controlId: 'field' }];
    instance.activeBtn = { btnId: 'btn', name: '填写', writeObject: 2, writeType: 1, writeControls };
    instance.fillRecordId = 'row';
    instance.btnRelateWorksheetId = 'worksheet';
    instance.fillRecordProps = { extra };
    const open = () => React.act(async () => instance.setStateFn({ fillRecordControlsVisible: true }));
    await open();
    assert.equal(attempts, 1);
    await click('[role=alert] button:first-child');
    assert.ok(fillProps);
    assert.equal(fillProps['title'], '填写');
    assert.equal(fillProps['recordId'], 'row');
    assert.equal(fillProps['worksheetId'], 'worksheet');
    assert.equal(fillProps['loadWorksheetRecord'], true);
    assert.equal(fillProps['writeControls'], writeControls);
    assert.equal(fillProps['extra'], extra);
    assert.equal(fillProps['onSubmit'], instance.fillRecordControls);
    assert.deepEqual(fillProps['customButton'], { btnId: 'btn', workId: 'work', instanceId: 'instance' });
    await click('[data-action="close-fill"]');
    assert.ok(!target.querySelector('[data-action="close-fill"]'));
    await open();
    await click('[data-action="close-fill"]');
    assert.equal(attempts, 2);
    assert.equal(confirmed, 2);
    assert.deepEqual(active, [true, false, true, false]);
  });
});
