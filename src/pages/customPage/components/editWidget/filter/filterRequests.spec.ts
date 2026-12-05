import type { SpecHarness } from '../../../../../../scripts/spec-harness';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const harness: SpecHarness = require('../../../../../../scripts/spec-harness.ts');

type Props = Record<string, unknown>;
const realReact: typeof import('react') = require('react');
function hooks() {
  let refIndex = 0;
  let stateIndex = 0;
  let oldDeps: readonly unknown[] | undefined;
  let cleanup: (() => void) | undefined;
  const refs: { current: unknown }[] = [];
  const stateUpdates: unknown[] = [];
  return {
    startRender() { refIndex = stateIndex = 0; },
    unmount: () => cleanup?.(),
    stateUpdates,
    react: {
      ...realReact,
      useRef: (current: unknown) => refs[refIndex++] ?? (refs[refIndex - 1] = { current }),
      useState: (initial: unknown) => {
        const index = stateIndex++;
        return [initial, (value: unknown) => { if (index === 2) stateUpdates.push(value); }];
      },
      useLayoutEffect: (run: () => (() => void), deps: readonly unknown[]) => {
        if (oldDeps && deps.every((dep, index) => Object.is(dep, oldDeps?.[index]))) return;
        cleanup?.();
        oldDeps = deps;
        cleanup = run();
      },
    },
  };
}
function load(file: string, hookState: ReturnType<typeof hooks>, stubs: Record<string, unknown>) {
  const code = harness.transformFileSync(path.join(__dirname, file))?.code;
  assert.ok(code);
  const moduleLike = { exports: {} };
  const alerts: unknown[] = [];
  new Function('module', 'exports', 'require', '_l', 'alert', code)(
    moduleLike, moduleLike.exports,
    (request: string) => {
      if (request === 'react') return hookState.react;
      if (request === 'react-redux') return { connect: () => (component: unknown) => component };
      if (request in stubs) return stubs[request];
      return /^(?:src\/|pages\/|ming-ui|worksheet\/|\.)/.test(request) ? {} : require(request);
    }, (text: string) => text, (message: unknown) => alerts.push(message),
  );
  const component = (moduleLike.exports as { default: (props: Props) => unknown }).default;
  return { alerts, render: (props: Props) => { hookState.startRender(); return component(props); } };
}
function deferred<Args, Result>() {
  const requests: { args: Args; resolve: (value: Result) => void; reject: (error: Error) => void }[] = [];
  const request = (args: Args) => new Promise<Result>((resolve, reject) => requests.push({ args, resolve, reject }));
  return { requests, request };
}
const settle = () => new Promise(resolve => setImmediate(resolve));

async function run() {
  const defaultHooks = hooks();
  const defaults = deferred<object, { items: { values: string[] }[] }>();
  const defCom = () => null;
  const defaultValue = load('FilterDefaultValue.tsx', defaultHooks, {
    'pages/widgetConfig/config/widget': { WIDGETS_TO_API_TYPE_ENUM: { RELATE_SHEET: 29 } },
    'worksheet/common/Sheet/QuickFilter/utils': { formatFilterValues: (_type: number, values: string[]) => values },
    'worksheet/common/ViewConfig/components/fastFilter/Edit/DefCom': defCom,
    'src/api/worksheet': { getWorksheetFilterById: defaults.request },
  });
  const updates: Props[] = [];
  const renderDefault = (source: string, filterId = 'filter') => {
    const tree = defaultValue.render({
      appPkg: { projectId: 'project' }, sheet: { worksheetId: 'sheet' },
      filter: { filterId }, dataType: 29, firstControlData: { controlId: 'field', dataSource: source },
      allControls: [], setFilter: (update: Props) => updates.push(update),
    }) as { props: { children: { type: unknown; props: { updateViewSet: (data: { values: string[] }) => void } } } };
    assert.equal(tree.props.children.type, defCom);
    return tree.props.children.props.updateViewSet;
  };
  renderDefault('source')({ values: ['A'] });
  renderDefault('source')({ values: ['B'] });
  defaults.requests[1]!.resolve({ items: [{ values: ['B'] }] });
  defaults.requests[0]!.resolve({ items: [{ values: ['A'] }] });
  await settle();
  assert.deepEqual(updates, [{ showDefsource: ['B'], values: ['B'] }]);
  renderDefault('source')({ values: ['old'] });
  renderDefault('source')({ values: [] });
  defaults.requests[2]!.reject(new Error('stale failure'));
  await settle();
  assert.equal(defaultValue.alerts.length, 0);
  assert.deepEqual(updates.at(-1), { showDefsource: undefined, values: [] });
  renderDefault('source')({ values: ['old source'] });
  renderDefault('new source');
  defaults.requests[3]!.resolve({ items: [{ values: ['old source'] }] });
  await settle();
  assert.equal(updates.length, 2);
  renderDefault('new source')({ values: ['error'] });
  defaults.requests[4]!.reject(new Error('current failure'));
  await settle();
  assert.equal(defaultValue.alerts.length, 1);
  renderDefault('new source')({ values: ['unmounted'] });
  defaultHooks.unmount();
  defaults.requests[5]!.resolve({ items: [{ values: ['unmounted'] }] });
  await settle();
  assert.equal(updates.length, 2);

  const relatedHooks = hooks();
  const related = deferred<{ worksheetId: string; relationWorksheetId: string }, { template: { controls: string[] } }>();
  const select = Object.assign(() => null, { Option: () => null });
  const showItem = load('FilterShowItem.tsx', relatedHooks, {
    antd: { Select: select }, 'ming-ui': { Icon: () => null },
    'src/api/worksheet': { getWorksheetInfo: related.request },
  });
  const renderRelated = (dataSource: string, worksheetId: string) => showItem.render({
    advancedSetting: {}, sheet: { worksheetId }, allControls: [], control: { controlId: 'same', type: 29, dataSource },
  });
  renderRelated('A', 'sheet');
  renderRelated('B', 'sheet');
  renderRelated('B', 'otherSheet');
  assert.deepEqual(related.requests.map(request => request.args), [
    { worksheetId: 'A', getTemplate: true, relationWorksheetId: 'sheet' },
    { worksheetId: 'B', getTemplate: true, relationWorksheetId: 'sheet' },
    { worksheetId: 'B', getTemplate: true, relationWorksheetId: 'otherSheet' },
  ]);
  related.requests[2]!.resolve({ template: { controls: ['latest'] } });
  related.requests[1]!.resolve({ template: { controls: ['old sheet'] } });
  related.requests[0]!.reject(new Error('old related source'));
  await settle();
  assert.deepEqual(relatedHooks.stateUpdates, [[], [], [], ['latest']]);
  assert.equal(showItem.alerts.length, 0);
}
void run();
