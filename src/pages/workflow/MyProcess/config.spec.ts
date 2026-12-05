const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { readdirSync }: typeof import('node:fs') = require('node:fs');
const { join }: typeof import('node:path') = require('node:path');
const { test }: typeof import('node:test') = require('node:test');
const { readability, TinyColor } = require('@ctrl/tinycolor');
const { ROOT, readSource, transformFileSync } = require('../../../../scripts/spec-harness.ts');

interface WorkflowStatusFixture {
  FLOW_NODE_TYPE_STATUS: Record<string, Record<string, { color?: string; shallowBg?: string }>>;
  INSTANCELOG_STATUS: Record<string, { bg?: string; shallowBg?: string }>;
  TABS: Record<string, number>;
  getStateParam: (tab: number) => unknown;
  covertTime: (time: number) => string;
}

const LIGHT_TOKENS: Record<string, string> = {
  'var(--color-text-secondary)': '#5d5d5d',
  'var(--color-primary-text)': '#003eb3',
  'var(--color-success-text)': '#216327',
  'var(--color-warning-text)': '#ad4e00',
  'var(--color-error-text)': '#c62828',
  'var(--color-background-primary)': '#ffffff',
  'var(--color-background-secondary)': '#fafafa',
  'var(--color-primary-transparent)': 'rgba(22, 119, 255, 0.12)',
  'var(--color-success-bg)': 'rgba(76, 175, 80, 0.12)',
  'var(--color-warning-bg)': 'rgba(255, 152, 0, 0.12)',
  'var(--color-error-bg)': 'rgba(244, 67, 54, 0.12)',
};

const DARK_TOKENS: Record<string, string> = {
  'var(--color-text-secondary)': '#b3b3b3',
  'var(--color-primary-text)': '#8dc5f8',
  'var(--color-success-text)': '#66bb6a',
  'var(--color-warning-text)': '#ff9800',
  'var(--color-error-text)': '#ef9a9a',
  'var(--color-background-primary)': '#222222',
  'var(--color-background-secondary)': '#090909',
  'var(--color-primary-transparent)': 'rgba(42, 130, 255, 0.2)',
  'var(--color-success-bg)': 'rgba(76, 175, 80, 0.2)',
  'var(--color-warning-bg)': 'rgba(255, 152, 0, 0.2)',
  'var(--color-error-bg)': 'rgba(244, 67, 54, 0.2)',
};

function composite(fgRaw: string, bgRaw: string): string {
  const fg = new TinyColor(fgRaw).toRgb();
  const bg = new TinyColor(bgRaw).toRgb();
  const a = fg.a;
  return new TinyColor({
    r: Math.round(fg.r * a + bg.r * (1 - a)),
    g: Math.round(fg.g * a + bg.g * (1 - a)),
    b: Math.round(fg.b * a + bg.b * (1 - a)),
  }).toHexString();
}

function loadConfig() {
  const prevL = Reflect.get(globalThis, '_l');
  Reflect.set(globalThis, '_l', (s: string, ...args: unknown[]) =>
    args.reduce<string>((acc, v, i) => acc.replace(`%${i}`, String(v)), s),
  );
  const restore = () => {
    if (prevL === undefined) {
      Reflect.deleteProperty(globalThis, '_l');
    } else {
      Reflect.set(globalThis, '_l', prevL);
    }
  };
  const compiled = transformFileSync(`${ROOT}/src/pages/workflow/MyProcess/config.ts`);
  assert.ok(compiled?.code);
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', compiled.code)(mod, mod.exports, (id: string) => require(id));
  return { config: mod.exports as WorkflowStatusFixture, restore };
}

test('FLOW_NODE_TYPE_STATUS and INSTANCELOG_STATUS use semantic tokens with >= 4.5:1 AA contrast in light & dark', () => {
  const { config, restore } = loadConfig();
  try {
    const { FLOW_NODE_TYPE_STATUS, INSTANCELOG_STATUS } = config;

    for (const [themeName, tokens] of [
      ['light', LIGHT_TOKENS],
      ['dark', DARK_TOKENS],
    ] as const) {
      const cardBg = tokens['var(--color-background-primary)'];

      for (const [nodeType, map] of Object.entries(FLOW_NODE_TYPE_STATUS)) {
        for (const [opType, entry] of Object.entries(map)) {
          assert.ok(entry.color?.startsWith('var(--color-'), `${nodeType}.${opType} color must use semantic token`);
          const fg = tokens[entry.color];
          assert.ok(fg, `Unknown color token ${entry.color}`);
          const rawBg = entry.shallowBg
            ? tokens[entry.shallowBg]
            : tokens['var(--color-background-secondary)'];
          assert.ok(rawBg, `Unknown bg token ${entry.shallowBg}`);
          const effectiveBg = composite(rawBg, cardBg);
          const ratio = readability(fg, effectiveBg);
          assert.ok(
            ratio >= 4.5,
            `[${themeName}] FLOW_NODE_TYPE_STATUS[${nodeType}][${opType}] contrast ${ratio.toFixed(2)} < 4.5`,
          );
        }
      }

      for (const [status, entry] of Object.entries(INSTANCELOG_STATUS)) {
        if (!entry.bg) continue;
        assert.ok(entry.bg.startsWith('var(--color-'), `INSTANCELOG_STATUS[${status}].bg must use semantic token`);
        assert.ok(
          entry.shallowBg?.startsWith('var(--color-'),
          `INSTANCELOG_STATUS[${status}].shallowBg must use semantic token`,
        );
        const fg = tokens[entry.bg];
        const rawBg = tokens[entry.shallowBg];
        const effectiveBg = composite(rawBg, cardBg);
        const ratio = readability(fg, effectiveBg);
        assert.ok(
          ratio >= 4.5,
          `[${themeName}] INSTANCELOG_STATUS[${status}] contrast ${ratio.toFixed(2)} < 4.5`,
        );
      }
    }
  } finally {
    restore();
  }
});

test('getStateParam and covertTime preserve existing contract', () => {
  const { config, restore } = loadConfig();
  try {
    const { getStateParam, covertTime, TABS } = config;
    assert.deepEqual(getStateParam(TABS.WAITING_APPROVE), { type: 4 });
    assert.deepEqual(getStateParam(TABS.WAITING_FILL), { type: 3 });
    assert.deepEqual(getStateParam(TABS.WAITING_EXAMINE), { type: 5, complete: false });
    assert.deepEqual(getStateParam(TABS.MY_SPONSOR), { type: 0 });
    assert.deepEqual(getStateParam(TABS.COMPLETE), { type: -1, complete: true });
    assert.equal(covertTime(90 * 60 * 1000), '1小时30分钟');
  } finally {
    restore();
  }
});

test('MyProcess stylesheets contain zero bare color-mix() for Chrome 103 compatibility', () => {
  const directory = 'src/pages/workflow/MyProcess';
  const stylesheets = readdirSync(join(ROOT, directory), { recursive: true, encoding: 'utf8' })
    .map(String)
    .filter(file => /\.(?:css|less)$/i.test(file));
  assert.ok(stylesheets.length > 0);
  for (const file of stylesheets) {
    const relPath = join(directory, file);
    const css = readSource(ROOT, relPath);
    assert.equal(/color-mix\s*\(/i.test(css), false, `${relPath} must not contain color-mix()`);
  }
});
