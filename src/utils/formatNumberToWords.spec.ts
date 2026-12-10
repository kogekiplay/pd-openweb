const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const test: typeof import('node:test').test = Reflect.get(globalThis, 'test') ?? require('node:test').test;
const {
  transformFileSync,
}: import('../../scripts/spec-harness.ts').SpecHarness = require('../../scripts/spec-harness.ts');

interface CurrencyWordsControl {
  advancedSetting?: { currencytype: '1' | '3' };
}

interface AmountControl {
  value?: number | string | null | undefined;
  dot?: number;
  advancedSetting?: { currency: string; currencynames: string };
}

interface CurrencyWordsModule {
  formatNumberToWords(control?: CurrencyWordsControl, relateControl?: AmountControl): string;
  toFixed(value: number | string, dot?: number): string;
}

// 提供浏览器全局，保留真实的 getAdvanceSetting 来读取 currencytype。
Reflect.set(globalThis, '_l', (text: string) => text);
Reflect.set(globalThis, 'safeParse', (text: string): unknown => JSON.parse(text));

const unrelatedModules = new Set([
  'worksheet/constants/enum',
  'src/pages/widgetConfig/config/setting',
  'src/pages/worksheet/components/CellControls/enum',
  'src/utils/common',
  'src/utils/copyToClipboard',
  'src/utils/expression',
  'src/utils/project',
]);
const widgetConfigCompiled = transformFileSync('src/pages/widgetConfig/config/index.ts');
if (!widgetConfigCompiled?.code) throw new Error('Unable to compile src/pages/widgetConfig/config/index.ts');
const widgetConfigModule: { exports: unknown } = { exports: {} };
// eslint-disable-next-line no-new-func
new Function('module', 'exports', widgetConfigCompiled.code)(widgetConfigModule, widgetConfigModule.exports);

const compiled = transformFileSync('src/utils/control.ts');
if (!compiled?.code) throw new Error('Unable to compile src/utils/control.ts');

const target: { exports: unknown } = { exports: {} };
// eslint-disable-next-line no-new-func
new Function('module', 'exports', 'require', compiled.code)(target, target.exports, (request: string): unknown => {
  if (request === 'src/pages/widgetConfig/config') return widgetConfigModule.exports;
  return unrelatedModules.has(request) ? {} : require(request);
});
const { formatNumberToWords, toFixed } = target.exports as CurrencyWordsModule;

const english: CurrencyWordsControl = { advancedSetting: { currencytype: '1' } };
const simplified: CurrencyWordsControl = {};
const traditional: CurrencyWordsControl = { advancedSetting: { currencytype: '3' } };

const englishCases: ReadonlyArray<readonly [value: number | string, expected: string]> = [
  [1.005, 'SAY ONE DOLLAR AND ONE CENT ONLY'],
  [1.015, 'SAY ONE DOLLAR AND TWO CENTS ONLY'],
  ['0', 'SAY ZERO DOLLARS ONLY'],
  [12, 'SAY TWELVE DOLLARS ONLY'],
  [12.34, 'SAY TWELVE DOLLARS AND THIRTY FOUR CENTS ONLY'],
  [12.346, 'SAY TWELVE DOLLARS AND THIRTY FIVE CENTS ONLY'],
  [9.995, 'SAY TEN DOLLARS ONLY'],
];
for (const [value, expected] of englishCases) {
  assert.strictEqual(formatNumberToWords(english, { value }), expected, `English amount ${value}`);
}
assert.strictEqual(formatNumberToWords(english, { value: 1.005, dot: 0 }), 'SAY ONE DOLLAR AND ONE CENT ONLY');

const negativeCases: ReadonlyArray<readonly [value: number, rounded: string, expected: string]> = [
  [-0.005, '-0.01', 'SAY MINUS ZERO DOLLARS AND ONE CENT ONLY'],
  [-1.005, '-1.01', 'SAY MINUS ONE DOLLAR AND ONE CENT ONLY'],
  [-0.004, '-0.00', 'SAY ZERO DOLLARS ONLY'],
];
for (const [value, rounded, expected] of negativeCases) {
  assert.strictEqual(toFixed(value, 2), rounded, `Decimal rounding for ${value}`);
  assert.strictEqual(formatNumberToWords(english, { value }), expected, `English negative amount ${value}`);
}

const euro: NonNullable<AmountControl['advancedSetting']> = {
  currency: JSON.stringify({ currencycode: 'EUR', symbol: '€' }),
  currencynames: JSON.stringify({ 0: '歐元', 1: 'Euros', 2: 'Euro', 3: 'Centimes', 4: 'Centime' }),
};
assert.strictEqual(
  formatNumberToWords(english, { value: 1.005, advancedSetting: euro }),
  'SAY ONE EURO AND ONE CENTIME ONLY',
);
assert.strictEqual(
  formatNumberToWords(english, { value: 2.015, advancedSetting: euro }),
  'SAY TWO EUROS AND TWO CENTIMES ONLY',
);

const chineseCases: ReadonlyArray<
  readonly [value: number, dot: number, rounded: string, simplifiedWords: string, traditionalWords: string]
> = [
  [1.005, 2, '1.01', '壹元零壹分', '壹圓零壹分'],
  [1.015, 2, '1.02', '壹元零贰分', '壹圓零貳分'],
  [12.55, 1, '12.6', '壹拾贰元陆角', '壹拾貳圓陸角'],
  [12.51, 0, '13', '壹拾叁元整', '壹拾參圓整'],
  [12.346, 4, '12.35', '壹拾贰元叁角伍分', '壹拾貳圓參角伍分'],
];
for (const [value, dot, rounded, simplifiedWords, traditionalWords] of chineseCases) {
  const amount = { value, dot };
  assert.strictEqual(toFixed(value, Math.min(dot, 2)), rounded, `Decimal rounding for ${value} with dot ${dot}`);
  assert.strictEqual(
    formatNumberToWords(simplified, amount),
    simplifiedWords,
    `Simplified amount ${value}, dot ${dot}`,
  );
  assert.strictEqual(
    formatNumberToWords(traditional, amount),
    traditionalWords,
    `Traditional amount ${value}, dot ${dot}`,
  );
}

const traditionalCurrencies: ReadonlyArray<readonly [code: string, configuredPrefix: string, expected: string]> = [
  ['CNY', '人民幣', '人民幣壹圓零貳分'],
  ['HKD', '港幣', '港幣壹圓零貳分'],
  ['TWD', '新臺幣', '新臺幣壹圓零貳分'],
  ['MOP', '澳門幣', '澳門幣壹圓零貳分'],
  ['EUR', '歐元', '壹圓零貳分'],
];
for (const [currencycode, prefix, expected] of traditionalCurrencies) {
  const advancedSetting = {
    currency: JSON.stringify({ currencycode }),
    currencynames: JSON.stringify({ 0: prefix }),
  };
  const amount = { value: 1.015, dot: 2, advancedSetting };
  assert.strictEqual(formatNumberToWords(traditional, amount), expected, `Traditional amount for ${currencycode}`);
  assert.strictEqual(formatNumberToWords(simplified, amount), '壹元零贰分', `Simplified amount for ${currencycode}`);
}

for (const control of [english, simplified, traditional]) {
  assert.strictEqual(formatNumberToWords(control), '');
  for (const value of [undefined, null, '', 0] as const) {
    assert.strictEqual(formatNumberToWords(control, { value }), '', `Empty amount ${JSON.stringify(value)}`);
  }
}

test('the en-US-only entry preserves English currency formatting across unit boundaries', () => {
  const { ToWords: RootToWords } = require('to-words');
  const legacy = new RootToWords({ localeCode: 'en-US', converterOptions: { currency: true } });
  for (const value of [0.01, 0.995, 99.999, 1_000.01, 1_000_000.05, -12_345.675]) {
    const rounded = Number(toFixed(value, 2));
    assert.equal(formatNumberToWords(english, { value }), `SAY ${legacy.convert(rounded).toLocaleUpperCase()}`);
  }
});
