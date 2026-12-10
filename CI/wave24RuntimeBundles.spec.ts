import type { ChunkGroup, Compilation, Module } from 'webpack';
import type { ComponentType, ReactNode } from 'react';
import type { TestContext } from 'node:test';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { readFileSync }: typeof import('node:fs') = require('node:fs');
const { join }: typeof import('node:path') = require('node:path');
const { test }: typeof import('node:test') = require('node:test');
const babel: typeof import('@babel/core') = require('@babel/core');

const root = join(__dirname, '..');
const aiScenario = 'desktop worksheet with first Connect AI dialog';
const aiIncreaseLimit = 7_300;
const interactions = [
  { chunk: 'export-sheet-dialog', source: '/ExportSheet/ExportSheet.tsx', label: 'first record export' },
  { chunk: 'export-attachment-dialog', source: '/ExportAttachment/ExportAttachmentDialog.tsx', label: 'first attachment export' },
  { chunk: 'worksheet-reference-dialog', source: '/WorksheetReference/WorksheetReferenceDialog.tsx', label: 'first worksheet reference' },
  {
    chunk: 'excel-import-error-dialog',
    source: '/ErrorDialog/ErrorDialogContent.tsx',
    companion: '/SetImportExcelCreateWorksheetOrApp/WorksheetItem.tsx',
    label: 'first Excel error report',
  },
] as const;
const combinations = new Map([
  ['desktop worksheet', { label: 'desktop worksheet with all four dialogs', ids: [0, 1, 2, 3], max: 1_417_000 }],
  ['desktop view embed', { label: 'desktop view embed with exports and error report', ids: [0, 1, 3], max: 1_108_000 }],
  ['desktop record deep link', { label: 'desktop record deep link with error report', ids: [3], max: 1_047_500 }],
]);

const worksheet = 'desktop worksheet';
const viewEmbed = 'desktop view embed';
const recordDeepLink = 'desktop record deep link';
const h5 = 'H5 five pages';
const wave30Boundaries = [
  {
    chunk: 'owner-panel',
    label: 'first owner picker',
    sources: ['/recordInfo/changeOwner.ts', '/quickSelectUser/index.tsx', '/GeneralSelect/ManageOftenUserDialog.tsx'],
    entries: [[recordDeepLink, 109_000]],
  },
  {
    chunk: 'app-index-side',
    label: 'first application sidebar',
    sources: ['/components/IndexSide/Animated.tsx', '/components/IndexSide/Content.tsx'],
    entries: [[worksheet, 58_000]],
  },
  {
    chunk: 'conditional-dialog',
    label: 'first conditional Dialog',
    sources: ['/ming-ui/components/Dialog/Dialog.tsx', '/antd/es/modal/index.js'],
    entries: [[h5, 23_000]],
  },
  {
    chunk: 'worksheet-search-editor',
    label: 'first search field editor',
    sources: ['/DesktopForm/widgets/Search/index.tsx'],
    entries: [[worksheet, 6_500], [viewEmbed, 8_000]],
  },
] as const;
const wave30Combination = 'desktop worksheet with application sidebar and search field editor';
const wave30FirstOpen = [
  ...wave30Boundaries.flatMap(({ entries, label }) =>
    entries.map(([entry, max]) => ({ entry, label: `${entry} with ${label}`, max })),
  ),
  { entry: worksheet, label: wave30Combination, max: 64_500 },
];
const lazyBoundaries = [
  {
    chunk: 'worksheet-batch-column-settings',
    source: '/ViewConfig/components/BatchSetDialog.tsx',
    label: 'first batch column settings',
    entries: [
      [worksheet, 7_000],
      [viewEmbed, 18_500],
    ],
  },
  {
    chunk: 'worksheet-debug-role-panel',
    source: '/AppDetail/RoleSelectPanel.tsx',
    companion: '/localforage/dist/localforage.js',
    label: 'first debug role selection',
    entries: [[worksheet, 14_500]],
  },
  {
    chunk: 'worksheet-create-item-dialog',
    source: '/WorkSheetLeft/CreateNewDialog.tsx',
    companion: '/components/CreateAIDialog.tsx',
    label: 'first create item dialog',
    entries: [[worksheet, 11_500]],
  },
  {
    chunk: 'worksheet-column-visibility-panel',
    source: '/ChangeColumn/ChangeColumn.tsx',
    label: 'first column visibility panel',
    entries: [
      [worksheet, 6_000],
      [viewEmbed, 6_000],
    ],
  },
] as const;
const lazyCombinations = new Map([
  [worksheet, { label: 'desktop worksheet with all four Wave 27 panels', max: 1_414_000 }],
  [viewEmbed, { label: 'desktop view embed with both Wave 27 panels', max: 1_114_000 }],
]);
const allWorksheetPanels = 'desktop worksheet with all eight Wave 24 and Wave 27 panels';
const firstOpenScenarios = lazyBoundaries.flatMap(({ entries, label }) =>
  entries.map(([entry, max]) => ({ entry, label: `${entry} with ${label}`, max })),
);

const mobileEmbed = 'mobile view embed';
const publicForm = 'public form with preall';
const wave31Chunks = {
  defaults: { name: 'form-default-function', sources: ['/FunctionEditorDialog/Func/exec.ts', '/FunctionEditorDialog/Func/enum.ts'] },
  calendar: { name: 'calendar-view-refresh', sources: ['/redux/actions/calendarview.ts'] },
  resource: { name: 'resource-view-refresh', sources: ['/redux/actions/resourceview.ts'] },
  externalLink: { name: 'worksheet-edit-external-link', sources: ['/WorkSheetLeft/ExternalLink.tsx'] },
  create: { name: 'worksheet-create-item-dialog', sources: ['/WorkSheetLeft/CreateNewDialog.tsx'] },
  dialog: { name: 'conditional-dialog', sources: ['/ming-ui/components/Dialog/Dialog.tsx'] },
  tooltip: { name: 'form-tooltip', sources: ['/ming-ui/antd-components/Tooltip/index.tsx'] },
};
type Wave31Chunk = keyof typeof wave31Chunks;
type FirstOpenBudget = { entry: string; label: string; max: number; cssMax?: number };
type Wave31Scenario = FirstOpenBudget & { chunks: Wave31Chunk[] };
const wave31FirstOpen: Wave31Scenario[] = ([
  { entry: worksheet, label: 'first default function', chunks: ['defaults'], max: 13_200 },
  { entry: worksheet, label: 'first calendar refresh', chunks: ['calendar'], max: 3_700 },
  { entry: worksheet, label: 'first resource refresh', chunks: ['resource'], max: 6_500 },
  { entry: worksheet, label: 'first external link editor', chunks: ['externalLink'], max: 7_700 },
  { entry: worksheet, label: 'all four Wave 31 capabilities', chunks: ['defaults', 'calendar', 'resource', 'externalLink'], max: 30_500 },
  { entry: worksheet, label: 'create item then external link editor', chunks: ['create', 'externalLink'], max: 17_000 },
  { entry: recordDeepLink, label: 'first default function', chunks: ['defaults'], max: 13_200 },
  { entry: viewEmbed, label: 'first default function', chunks: ['defaults'], max: 12_700 },
  { entry: viewEmbed, label: 'first calendar refresh', chunks: ['calendar'], max: 3_700 },
  { entry: viewEmbed, label: 'first resource refresh', chunks: ['resource'], max: 6_500 },
  { entry: viewEmbed, label: 'first conditional Dialog', chunks: ['dialog'], max: 0, cssMax: 1_200 },
  { entry: viewEmbed, label: 'first form Tooltip', chunks: ['tooltip'], max: 0, cssMax: 250 },
  { entry: viewEmbed, label: 'first Dialog and Tooltip', chunks: ['dialog', 'tooltip'], max: 0, cssMax: 1_400 },
  { entry: viewEmbed, label: 'all five Wave 31 capabilities', chunks: ['defaults', 'calendar', 'resource', 'dialog', 'tooltip'], max: 22_600 },
  { entry: mobileEmbed, label: 'first default function', chunks: ['defaults'], max: 12_700 },
  { entry: h5, label: 'first default function', chunks: ['defaults'], max: 12_700 },
  { entry: h5, label: 'first calendar refresh', chunks: ['calendar'], max: 3_700 },
  { entry: h5, label: 'first resource refresh', chunks: ['resource'], max: 6_500 },
  { entry: h5, label: 'all three Wave 31 capabilities', chunks: ['defaults', 'calendar', 'resource'], max: 22_600 },
  { entry: publicForm, label: 'first default function', chunks: ['defaults'], max: 12_700 },
] satisfies Wave31Scenario[]).map(scenario => ({ ...scenario, label: `${scenario.entry} with ${scenario.label}` }));

const budgets = new Map([
  [worksheet, 1_307_000],
  [aiScenario, 1_390_500],
  [viewEmbed, 1_073_000],
  [mobileEmbed, 680_000],
  [recordDeepLink, 932_000],
  [publicForm, 508_000],
  [h5, 766_000],
  ['index', 350_000],
  ['desktop worksheet with currency words', 1_392_500],
  ['desktop worksheet with map', 1_386_000],
  ['desktop worksheet with currency words and map', 1_394_500],
  ['desktop record deep link with currency words', 1_048_000],
  ['desktop record deep link with map', 1_041_000],
  ['desktop record deep link with currency words and map', 1_049_500],
  ['desktop view embed with currency words', 1_102_000],
  ['desktop view embed with map', 1_095_500],
  ['desktop view embed with currency words and map', 1_104_000],
  ['H5 five pages with currency words', 810_500],
  ['H5 five pages with map', 803_500],
  ['H5 five pages with currency words and map', 812_000],
  ['public form with preall with currency words', 542_000],
  ['public form with preall with map', 535_000],
  ['public form with preall with currency words and map', 543_500],
  ['public form with tooltip and preall', 540_000],
  ['public form with tooltip, currency words, map and preall', 550_500],
  ...Array.from(combinations.values(), ({ label, max }) => [label, max] as const),
  ...Array.from(lazyCombinations.values(), ({ label, max }) => [label, max] as const),
  [allWorksheetPanels, 1_447_000],
  [wave30Combination, 1_392_000],
]);

type Graph = { name: string; expected: number; verified: number };
type Report = {
  sizes: Map<string, number>;
  cssSizes: Map<string, number>;
  graphs: Graph[];
  scenarios: number;
  repeatedFactories: number;
  vmTotal: number;
};

function validate(report: Report) {
  for (const [label, max] of budgets) {
    const bytes = report.sizes.get(label);
    assert.ok(bytes !== undefined, `Missing scenario ${label}`);
    assert.ok(bytes <= max, `${label}: ${bytes} B gzip, limit <= ${max} B`);
  }
  const aiIncrease = report.sizes.get(aiScenario)! - report.sizes.get('desktop worksheet')!;
  assert.ok(aiIncrease > 0, 'First Connect AI dialog must add async JS to the worksheet');
  assert.ok(aiIncrease <= aiIncreaseLimit, `First Connect AI dialog adds ${aiIncrease} B gzip, limit <= ${aiIncreaseLimit} B`);
  const firstOpens: FirstOpenBudget[] = [...firstOpenScenarios, ...wave30FirstOpen, ...wave31FirstOpen];
  for (const { entry, label, max, cssMax } of firstOpens) {
    const bytes = report.sizes.get(label);
    assert.ok(bytes !== undefined, `Missing scenario ${label}`);
    const increase = bytes - report.sizes.get(entry)!;
    if (max === 0) {
      assert.equal(increase, 0, `${label} must add 0 B JS`);
      const css = report.cssSizes.get(label)! - report.cssSizes.get(entry)!;
      assert.ok(css > 0 && cssMax !== undefined && css <= cssMax,
        `${label} adds ${css} B CSS gzip, expected > 0 and <= ${cssMax} B`);
    } else {
      assert.ok(increase > 0, `${label} must add async JS`);
      assert.ok(increase <= max, `${label} adds ${increase} B gzip, limit <= ${max} B`);
    }
  }
  assert.ok(report.scenarios >= 79, `Expected at least 79 Wave 23 scenarios, got ${report.scenarios}`);
  for (const { label } of interactions) assert.ok(report.sizes.has(label), `Missing scenario ${label}`);
  assert.equal(
    report.sizes.size - interactions.length - combinations.size - firstOpenScenarios.length -
      lazyCombinations.size - wave30FirstOpen.length - wave31FirstOpen.length - 1,
    report.scenarios + 1,
    'Base scenario totals must include the first AI dialog',
  );
  assert.equal(report.sizes.size, 122, 'Expected 122 unique production scenarios');
  assert.equal(report.repeatedFactories, 0, 'Duplicate module factories');
  assert.deepEqual(report.graphs.map(graph => graph.name), ['desktop', 'singleExtractModules', 'single']);
  let verified = 0;
  for (const graph of report.graphs) {
    assert.ok(graph.expected > 0, `${graph.name} has no async JS/CSS assets`);
    assert.equal(graph.verified, graph.expected, `${graph.name} VM asset coverage`);
    verified += graph.verified;
  }
  assert.equal(report.vmTotal, verified, 'VM aggregate total');
}

type Fixture = {
  h: typeof import('react')['createElement'];
  target: import('happy-dom').HTMLElement;
  render: (node: ReactNode) => Promise<void>;
  act: typeof import('react')['act'];
};
type Inspection = {
  names: (...keys: string[]) => ChunkGroup[];
  measure: (label: string, groups: ChunkGroup[], limit?: number) => string;
  checkRuntimeUrls: () => { vm: number; js: number; css: number };
};
type Wave23 = {
  withFixture: (run: (fixture: Fixture) => Promise<void>) => Promise<void>;
  fixtureSource: <T>(filename: string, mocks: Record<string, unknown>) => T;
  verify: (context: Pick<TestContext, 'diagnostic' | 'skip'>) => Promise<void>;
};

type ConcatenatedModule = Module & { modules?: Iterable<Module> };

function containsModule(compilation: Compilation, groups: ChunkGroup[], source: string) {
  function contains(module: ConcatenatedModule): boolean {
    if (module.nameForCondition()?.replaceAll('\\', '/').endsWith(source)) return true;
    return module.modules ? Array.from(module.modules).some(child => contains(child)) : false;
  }
  const chunks = new Set(groups.flatMap(group => group.chunks));
  return Array.from(chunks).some(chunk => {
    if (![...chunk.files].some(file => file.endsWith('.js'))) return false;
    return Array.from(compilation.chunkGraph.getChunkModulesIterable(chunk)).some(module => contains(module));
  });
}

function assertWave30Boundary(
  label: string,
  sources: readonly string[],
  coldContains: (source: string) => boolean,
  firstOpenContains: (source: string) => boolean,
) {
  for (const source of sources) {
    assert.ok(!coldContains(source), `${label} starts with ${source}`);
    assert.ok(firstOpenContains(source), `${label} did not load ${source}`);
  }
}

// Reuse Wave 23's compiler, scenarios, factory registry and VM checks. Its executable
// spec has no exports, so capture the production test and observe its inspector locally.
function loadWave23(observe: (compilation: Compilation, inspector: Inspection) => void = () => {}): Wave23 {
  const filename = join(__dirname, 'wave23RuntimeBundles.spec.ts');
  const code = babel.transformFileSync(filename, {
    envName: 'production',
    plugins: ['@babel/plugin-transform-modules-commonjs'],
  })?.code;
  assert.ok(code, filename);
  let verify: Wave23['verify'] | undefined;
  const localRequire = (id: string): unknown => id === 'node:test' ? {
    test(name: string, run: Wave23['verify']) {
      if (name.startsWith('production bundles meet Wave 23 gzip budgets')) verify = run;
    },
  } : require(id);
  const fixtures: Omit<Wave23, 'verify'> = new Function('require', '__dirname', 'exports', 'observe', `${code}
    const inspectWave23 = inspect;
    inspect = (compilation, langBytes) => {
      const inspector = inspectWave23(compilation, langBytes);
      observe(compilation, inspector);
      return inspector;
    };
    return { withFixture, fixtureSource };
  `)(localRequire, __dirname, {}, observe);
  assert.ok(verify, 'Wave 23 production test registration');
  return { ...fixtures, verify };
}

test('ConnectAiEntry waits for project tokens, recovers a failed chunk and closes', async () => {
  const { withFixture, fixtureSource } = loadWave23();
  const shared = fixtureSource<{ default: unknown }>('src/utils/retryableComponent.tsx', {}).default;
  const filename = 'src/pages/PageHeader/components/CommonUserHandle/ConnectAiEntry.tsx';
  assert.match(readFileSync(join(root, filename), 'utf8'), /webpackChunkName:\s*"connect-ai-dialog"/);
  await withFixture(async ({ h, target, render, act }) => {
    const requests: unknown[] = [];
    const tokens = [{ id: 'personal-token' }];
    const received: unknown[] = [];
    let resolveTokens!: (value: typeof tokens) => void;
    const tokenRequest = new Promise<typeof tokens>(resolve => { resolveTokens = resolve; });
    let imports = 0;
    const { default: Entry } = fixtureSource<{ default: ComponentType<{ projectId: string }> }>(filename, {
      'styled-components': { __esModule: true, default: { button: () => 'button' } },
      'ming-ui/components/Icon': () => null,
      'src/utils/retryableComponent': shared,
      'src/api/openAuthor': { getPATsByProject: (args: unknown) => {
        requests.push(args);
        return tokenRequest;
      } },
      get './ConnectAiDialog'() {
        if (++imports === 1) throw new Error('temporary Connect AI chunk failure');
        return ({ visible, projectId, initialPersonalTokens, onCancel }: {
          visible: boolean; projectId: string; initialPersonalTokens: unknown; onCancel: () => void;
        }) => {
          received.push({ visible, projectId, initialPersonalTokens });
          return h('div', { role: 'dialog' }, h('button', { onClick: onCancel }, 'Close'));
        };
      },
    });
    const button = (selector: string) => {
      const found = target.querySelector<import('happy-dom').HTMLButtonElement>(selector);
      assert.ok(found, selector);
      return found;
    };
    await render(h(Entry, { projectId: 'project-24' }));
    assert.equal(imports, 0);
    await act(async () => button('button').click());
    assert.deepEqual(requests, [{ status: 1, projectId: 'project-24' }]);
    assert.equal(button('button').disabled, true);
    assert.equal(imports, 0);
    await act(async () => resolveTokens(tokens));
    assert.equal(imports, 1);
    assert.equal(target.querySelector('[role="dialog"]'), null);
    await act(async () => button('[role="alert"] button').click());
    assert.equal(imports, 2);
    assert.deepEqual(received, [{ visible: true, projectId: 'project-24', initialPersonalTokens: tokens }]);
    await act(async () => button('[role="dialog"] button').click());
    assert.equal(target.querySelector('[role="dialog"]'), null);
    assert.equal(button('button').disabled, false);
  });
});

test('util-pure truncation preserves UTF-16 bytes, boxed strings and invalid input', () => {
  const { fixtureSource } = loadWave23();
  const { getStrBytesLength } = fixtureSource<{
    getStrBytesLength: (value?: unknown, limit?: number) => string | String | undefined;
  }>('src/pages/Role/PortalCon/tabCon/util-pure.ts', {});
  function legacy(value: string | String = '', limit = 16) {
    if (value.replace(/[^\u0020-\u007F]/g, '**').length <= limit) return value;
    let output = '';
    let bytes = 0;
    for (let i = 0; i < value.length; i++) {
      const char = value.charAt(i);
      bytes += /[\u0020-\u007F]/.test(char) ? 1 : 2;
      if (!(bytes <= limit)) return output;
      output += char;
    }
    return undefined;
  }
  const alphabet = ['\u001f', ' ', 'A', '\u007f', '\u0080', '中', '\ud83d', '\ude00'];
  const samples = ['', '😀', ...alphabet, ...alphabet.flatMap(a => alphabet.map(b => a + b))];
  for (const sample of samples) {
    for (const value of [sample, new String(sample)]) {
      for (const limit of [undefined, -Infinity, -1, -0, 0.5, 1, 2, 3, 4, 5, NaN, Infinity]) {
        assert.equal(getStrBytesLength(value, limit), legacy(value, limit), `sample ${JSON.stringify(sample)}, limit ${limit}`);
      }
    }
  }
  assert.equal(getStrBytesLength(), legacy());
  for (const invalid of [null, 0, false, [], {}, Symbol('invalid'), { length: 0 }, Object.create(String.prototype)]) {
    assert.throws(() => getStrBytesLength(invalid), TypeError);
  }
});

test('Bundle budgets reject missing interactions, excess AI growth, duplicate factories and incomplete VM coverage', () => {
  assert.equal(budgets.size, 32);
  assert.equal(firstOpenScenarios.length, 6);
  assert.equal(wave30FirstOpen.length, 6);
  assert.equal(new Set(wave31FirstOpen.map(({ label }) => label)).size, 20);
  const sample = (): Report => ({
    sizes: new Map([
      ...budgets,
      [aiScenario, budgets.get(worksheet)! + 1],
      ...interactions.map(({ label }) => [label, 1] as const),
      ...firstOpenScenarios.map(({ entry, label }) => [label, budgets.get(entry)! + 1] as const),
      ...wave30FirstOpen.map(({ entry, label }) => [label, budgets.get(entry)! + 1] as const),
      ...wave31FirstOpen.map(({ entry, label, max }) => [label, budgets.get(entry)! + (max === 0 ? 0 : 1)] as const),
      ...Array.from({ length: 122 - budgets.size - interactions.length - firstOpenScenarios.length - wave31FirstOpen.length -
        wave30FirstOpen.length + 1 }, (_, i) =>
        [`other scenario ${i}`, 1] as const,
      ),
    ]),
    cssSizes: new Map([[viewEmbed, 10_000], ...wave31FirstOpen.filter(({ max }) => max === 0)
      .map(({ label, cssMax }) => [label, 10_000 + cssMax!] as const)]),
    graphs: ['desktop', 'singleExtractModules', 'single'].map(name => ({ name, expected: 10, verified: 10 })),
    scenarios: 79,
    repeatedFactories: 0,
    vmTotal: 30,
  });
  const report = sample();
  validate(report);
  report.sizes.delete('desktop worksheet');
  assert.throws(() => validate(report), /Missing scenario desktop worksheet/);
  const limit = budgets.get('desktop worksheet');
  assert.ok(limit !== undefined);
  const overBudget = limit + 1;
  report.sizes.set('desktop worksheet', overBudget);
  assert.throws(() => validate(report), { message: `desktop worksheet: ${overBudget} B gzip, limit <= ${limit} B` });
  const missingInteraction = sample();
  missingInteraction.sizes.delete(interactions[0].label);
  assert.throws(() => validate(missingInteraction), /Missing scenario first record export/);
  const excessiveAi = sample();
  const aiLimit = budgets.get(aiScenario);
  assert.ok(aiLimit !== undefined);
  excessiveAi.sizes.set(aiScenario, aiLimit + 1);
  assert.throws(() => validate(excessiveAi), { message: `${aiScenario}: ${aiLimit + 1} B gzip, limit <= ${aiLimit} B` });
  excessiveAi.sizes.set(aiScenario, excessiveAi.sizes.get(worksheet)! + aiIncreaseLimit + 1);
  assert.throws(() => validate(excessiveAi), {
    message: `First Connect AI dialog adds ${aiIncreaseLimit + 1} B gzip, limit <= ${aiIncreaseLimit} B`,
  });
  const missingFirstOpen = sample();
  const firstOpen = firstOpenScenarios.find(({ label }) => label === `${worksheet} with first batch column settings`);
  assert.ok(firstOpen);
  missingFirstOpen.sizes.delete(firstOpen.label);
  assert.throws(() => validate(missingFirstOpen), /Missing scenario desktop worksheet with first batch column settings/);
  const coldFirstOpen = sample();
  const baseBytes = coldFirstOpen.sizes.get(firstOpen.entry)!;
  coldFirstOpen.sizes.set(firstOpen.label, baseBytes);
  assert.throws(() => validate(coldFirstOpen), /must add async JS/);
  coldFirstOpen.sizes.set(firstOpen.label, baseBytes + firstOpen.max + 1);
  assert.throws(() => validate(coldFirstOpen), {
    message: `${firstOpen.label} adds ${firstOpen.max + 1} B gzip, limit <= ${firstOpen.max} B`,
  });
  const embedFirstOpen = firstOpenScenarios.find(({ label }) => label === `${viewEmbed} with first batch column settings`);
  assert.ok(embedFirstOpen);
  const embedReport = sample();
  const embedBaseBytes = embedReport.sizes.get(embedFirstOpen.entry)!;
  embedReport.sizes.set(embedFirstOpen.label, embedBaseBytes + embedFirstOpen.max);
  validate(embedReport);
  embedReport.sizes.set(embedFirstOpen.label, embedBaseBytes + embedFirstOpen.max + 1);
  assert.throws(
    () => validate(embedReport),
    { message: `${embedFirstOpen.label} adds ${embedFirstOpen.max + 1} B gzip, limit <= ${embedFirstOpen.max} B` },
  );
  assert.throws(() => validate({ ...sample(), repeatedFactories: 1 }), /Duplicate module factories/);
  assert.throws(() => validate({ ...sample(), vmTotal: 29 }), /VM aggregate total/);
  for (const { entry, label, max } of wave30FirstOpen) {
    const first = sample();
    first.sizes.delete(label);
    assert.throws(() => validate(first), /Missing scenario/);
    const base = first.sizes.get(entry)!;
    first.sizes.set(label, base);
    assert.throws(() => validate(first), /must add async JS/);
    if (label === wave30Combination) first.sizes.set(entry, 1_300_000);
    first.sizes.set(label, first.sizes.get(entry)! + max + 1);
    assert.throws(() => validate(first), /adds .* limit/);
  }
  const combo = sample();
  combo.sizes.set(wave30Combination, 1_392_001);
  assert.throws(() => validate(combo), /limit <= 1392000 B/);
  for (const { label, sources } of wave30Boundaries) {
    assertWave30Boundary(label, sources, () => false, () => true);
    for (const missing of sources) {
      assert.throws(() => assertWave30Boundary(label, sources, source => source === missing, () => true), /starts with/);
      assert.throws(() => assertWave30Boundary(label, sources, () => false, source => source !== missing), /did not load/);
    }
  }
  for (const { entry, label, max, cssMax } of wave31FirstOpen) {
    const first = sample();
    const cold = first.sizes.get(entry)!;
    first.sizes.delete(label);
    assert.throws(() => validate(first), /Missing scenario/);
    first.sizes.set(label, cold + max + 1);
    assert.throws(() => validate(first), max === 0 ? /must add 0 B JS/ : /adds .* limit/);
    if (cssMax !== undefined) {
      first.sizes.set(label, cold);
      first.cssSizes.set(label, first.cssSizes.get(entry)! + cssMax + 1);
      assert.throws(() => validate(first), /CSS gzip/);
      first.cssSizes.set(label, first.cssSizes.get(entry)!);
      assert.throws(() => validate(first), /CSS gzip/);
    }
  }
  assert.throws(() => validate({ ...sample(), graphs: report.graphs.map(graph => ({ ...graph, verified: 9 })) }), /VM asset coverage/);
});

test('Wave 24 production bundles meet tightened gzip budgets', async t => {
  if (process.env['WAVE20_VERIFY_BUNDLES'] !== '1') {
    t.skip('set WAVE20_VERIFY_BUNDLES=1 to verify fresh production graphs in memory');
    return;
  }
  const report: Report = { sizes: new Map(), cssSizes: new Map(), graphs: [], scenarios: 0, repeatedFactories: -1, vmTotal: -1 };
  const record = (line: string) => {
    t.diagnostic(line);
    const size = /^(.*) (\d+)\/(\d+) B$/.exec(line);
    if (size) {
      const [, label, bytes, css] = size;
      assert.ok(label && !report.sizes.has(label), `Duplicate scenario ${label}`);
      report.sizes.set(label, Number(bytes));
      report.cssSizes.set(label, Number(css));
    }
    const summary = /^(\d+) scenarios with (zero|\d+) duplicated factories\. VM verified all (\d+) async JS\/CSS assets\.$/.exec(line);
    if (summary) {
      report.scenarios = Number(summary[1]);
      report.repeatedFactories = summary[2] === 'zero' ? 0 : Number(summary[2]);
      report.vmTotal = Number(summary[3]);
    }
  };
  const { verify } = loadWave23((compilation, inspector) => {
    for (const warning of compilation.warnings) {
      assert.doesNotMatch(warning.message, /maximum call stack|stack overflow/i);
    }
    const { measure, checkRuntimeUrls } = inspector;
    inspector.measure = (label, groups, limit) => {
      const result = measure(label, groups, limit);
      for (const scenario of wave31FirstOpen.filter(({ entry }) => entry === label)) {
        const opened: ChunkGroup[] = [];
        for (const chunk of scenario.chunks) {
          const { name, sources } = wave31Chunks[chunk];
          const additional = inspector.names(name);
          const firstOpen = [...groups, ...additional];
          if (chunk === 'dialog' || chunk === 'tooltip') {
            for (const source of sources) {
              assert.ok(containsModule(compilation, groups, source), `${label} must already register ${source}`);
            }
            const initialFiles = new Set(groups.flatMap(group => group.getFiles()));
            assert.ok(additional.some(group => group.getFiles().some(file => file.endsWith('.css') && !initialFiles.has(file))),
              `${label} did not load styles for ${name}`);
          } else {
            assertWave30Boundary(scenario.label, sources,
              source => containsModule(compilation, groups, source),
              source => containsModule(compilation, firstOpen, source));
          }
          opened.push(...additional);
        }
        const measured = measure(scenario.label, [...groups, ...opened]);
        assert.equal(measure(scenario.label, [...groups, ...opened, ...opened]), measured,
          'Reopening a capability must not increase the resource union');
        record(measured);
      }
      const wave30Opened: ChunkGroup[] = [];
      for (const boundary of wave30Boundaries) {
        if (!boundary.entries.some(([entry]: readonly [string, number]) => entry === label)) continue;
        const added = inspector.names(boundary.chunk);
        const firstOpen = [...groups, ...added];
        assertWave30Boundary(
          label,
          boundary.sources,
          source => containsModule(compilation, groups, source),
          source => containsModule(compilation, firstOpen, source),
        );
        record(measure(`${label} with ${boundary.label}`, firstOpen));
        wave30Opened.push(...added);
      }
      if (label === worksheet) {
        const members = [...groups, ...wave30Opened];
        const combined = measure(wave30Combination, members);
        assert.equal(measure(wave30Combination, [...members, ...wave30Opened]), combined,
          'Reopening either capability must not increase the resource union');
        record(combined);
      }
      if (label === 'desktop worksheet') {
        const ai = inspector.names('connect-ai-dialog');
        const initial = new Set(groups.flatMap(group => group.getFiles()));
        assert.ok(ai.some(group => group.getFiles().some(file => file.endsWith('.js') && !initial.has(file))));
        record(measure(aiScenario, [...groups, ...ai]));
      }
      const openedDialogs: ChunkGroup[] = [];
      const combination = combinations.get(label);
      if (combination) {
        for (const source of interactions.flatMap(interaction =>
          'companion' in interaction ? [interaction.source, interaction.companion] : [interaction.source],
        )) {
          assert.ok(!containsModule(compilation, groups, source), `${label} starts with ${source}`);
        }
        for (const id of combination.ids) {
          const interaction = interactions[id];
          assert.ok(interaction);
          const added = inspector.names(interaction.chunk);
          const firstOpen = [...groups, ...added];
          assert.ok(containsModule(compilation, firstOpen, interaction.source), `${label} did not load ${interaction.source}`);
          if ('companion' in interaction) {
            assert.ok(containsModule(compilation, firstOpen, interaction.companion), `${label} did not load ${interaction.companion}`);
          }
          if (label === 'desktop worksheet') record(measure(interaction.label, firstOpen));
          openedDialogs.push(...added);
        }
        record(measure(combination.label, [...groups, ...openedDialogs]));
      }
      const lazyCombination = lazyCombinations.get(label);
      if (lazyCombination) {
        const openedPanels: ChunkGroup[] = [];
        for (const boundary of lazyBoundaries) {
          if (!boundary.entries.some(([entry]: readonly [string, number]) => entry === label)) continue;
          assert.ok(!containsModule(compilation, groups, boundary.source), `${label} starts with ${boundary.source}`);
          const added = inspector.names(boundary.chunk);
          const firstOpen = [...groups, ...added];
          assert.ok(containsModule(compilation, firstOpen, boundary.source), `${label} did not load ${boundary.source}`);
          if ('companion' in boundary) {
            assert.ok(!containsModule(compilation, groups, boundary.companion), `${label} starts with ${boundary.companion}`);
            assert.ok(containsModule(compilation, firstOpen, boundary.companion), `${label} did not load ${boundary.companion}`);
          }
          record(measure(`${label} with ${boundary.label}`, firstOpen));
          openedPanels.push(...added);
        }
        record(measure(lazyCombination.label, [...groups, ...openedPanels]));
        if (label === worksheet) {
          record(measure(allWorksheetPanels, [...groups, ...openedDialogs, ...openedPanels]));
        }
      }
      return result;
    };
    inspector.checkRuntimeUrls = () => {
      const result = checkRuntimeUrls();
      const entries = [...compilation.entrypoints.keys()];
      const name = entries.some(key => key.startsWith('index-')) ? 'desktop' :
        entries.some(key => key.startsWith('publicworksheet-')) ? 'single' : 'singleExtractModules';
      const expected = [...compilation.chunks].filter(chunk => !chunk.canBeInitial())
        .flatMap(chunk => [...chunk.files]).filter(file => /\.(js|css)$/.test(file)).length;
      report.graphs.push({ name, expected, verified: result.vm });
      return result;
    };
  });
  await verify({ diagnostic: record, skip: message => assert.fail(message ?? 'Wave 23 production check skipped') });
  validate(report);
  t.diagnostic(`${budgets.size} gzip limits passed, ${report.sizes.size} scenarios with zero duplicate factories, 0 Terser stack overflows`);
});
