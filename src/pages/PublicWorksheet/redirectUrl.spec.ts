const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { transformFileSync }: import('../../../scripts/spec-harness').SpecHarness = require('../../../scripts/spec-harness.ts');

interface PublicWorksheetUtilsExports {
  getAfterSubmitJumpUrl: (afterSubmit?: Record<string, unknown>, fillData?: Array<Record<string, unknown>>) => string;
}

function loadUtils(): PublicWorksheetUtilsExports {
  const compiled = transformFileSync(path.join(__dirname, 'utils.ts'), {
    babelrc: false,
    plugins: ['@babel/plugin-transform-modules-commonjs'],
  });
  assert.ok(compiled?.code);
  const mod: { exports: Partial<PublicWorksheetUtilsExports> } = { exports: {} };

  const transferValue = (value = '') => {
    const result: Array<{ cid?: string; staticValue?: string }> = [];
    const regex = /\$([^$]+)\$/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null = null;
    while ((match = regex.exec(value)) !== null) {
      if (match.index > lastIndex) {
        result.push({ staticValue: value.slice(lastIndex, match.index) });
      }
      result.push({ cid: match[1] });
      lastIndex = regex.lastIndex;
    }
    if (lastIndex < value.length) {
      result.push({ staticValue: value.slice(lastIndex) });
    }
    return result;
  };

  Reflect.set(globalThis, 'navigator', { userAgent: 'Chrome/120', platform: 'MacIntel' });
  Reflect.set(globalThis, 'safeParse', (v: unknown) => {
    try {
      return typeof v === 'string' ? JSON.parse(v) : v;
    } catch {
      return {};
    }
  });
  Reflect.set(globalThis, '_l', (s: string) => s);

  const localRequire = (req: string): unknown => {
    if (req === 'lodash' || req === 'moment') return require(req);
    if (req === 'query-string') return { parse: () => ({}) };
    if (req === 'src/pages/FormExtend/enum') return { FILLLIMIT_TYPE: {} };
    if (req === 'src/utils/controlCommon') return { transferValue };
    return {};
  };

  new Function('module', 'exports', 'require', compiled.code)(mod, mod.exports, localRequire);
  return mod.exports as PublicWorksheetUtilsExports;
}

const { getAfterSubmitJumpUrl } = loadUtils();

const fillData = [
  { controlId: 'order_no', value: 'ORD-42' },
  { controlId: 'user_name', value: 'Alice' },
  { controlId: 'legacy_url', value: 'https://legacy.example.com/done' },
];

assert.equal(getAfterSubmitJumpUrl({ action: 1, content: 'ok' }, fillData), '');
assert.equal(
  getAfterSubmitJumpUrl(
    { action: 2, content: JSON.stringify({ value: 'https://shop.example.com/pay?order=$order_no$&u=$user_name$' }) },
    fillData,
  ),
  'https://shop.example.com/pay?order=ORD-42&u=Alice',
);
assert.equal(
  getAfterSubmitJumpUrl(
    { action: 2, content: JSON.stringify({ value: 'https://shop.example.com/pay?missing=$missing_id$' }) },
    fillData,
  ),
  'https://shop.example.com/pay?missing=',
);
assert.equal(
  getAfterSubmitJumpUrl(
    { action: 2, content: JSON.stringify({ value: 'https://static.example.com/thanks' }) },
    fillData,
  ),
  'https://static.example.com/thanks',
);
assert.equal(
  getAfterSubmitJumpUrl(
    { action: 2, content: JSON.stringify({ isControl: true, value: { controlId: 'legacy_url' } }) },
    fillData,
  ),
  'https://legacy.example.com/done',
);

// Also verify PublicConfig rejects wrapped empty JSON redirect URLs
const publicConfigHarness = require('../../../scripts/spec-fixtures/publicConfigLoader.ts') as {
  current: string;
  setup: (source: string, configure: (d: Record<string, Record<string, string>>) => void) => {
    instance: { validateConfigData: () => boolean };
    events: unknown[][];
  };
};

for (const emptyContent of [
  JSON.stringify({ value: '' }),
  JSON.stringify({ value: '   ' }),
  JSON.stringify({ isControl: true, value: {} }),
]) {
  const s = publicConfigHarness.setup(publicConfigHarness.current, d => {
    d['extendDatas']!['afterSubmit'] = JSON.stringify({ action: 2, content: emptyContent });
  });
  assert.equal(s.instance.validateConfigData(), false, `must reject empty redirect payload: ${emptyContent}`);
}

const validWrapped = publicConfigHarness.setup(publicConfigHarness.current, d => {
  d['extendDatas']!['afterSubmit'] = JSON.stringify({
    action: 2,
    content: JSON.stringify({ value: 'https://example.com/$field$' }),
  });
});
assert.equal(validWrapped.instance.validateConfigData(), true);

console.log('PublicWorksheet redirect URL tests passed');
