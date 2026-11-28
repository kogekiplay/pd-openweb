(() => {
  const assert: typeof import('node:assert/strict') = require('node:assert/strict');
  const fs: typeof import('node:fs') = require('node:fs');
  const path: typeof import('node:path') = require('node:path');
  const { transformFileSync }: import('../../../scripts/spec-harness').SpecHarness = require('../../../scripts/spec-harness.ts');

  interface PublicWorksheetUtilsExports {
    getAfterSubmitJumpUrl: (afterSubmit?: Record<string, unknown>, fillData?: Array<Record<string, unknown>>) => string;
    sanitizeRedirectUrl: (rawUrl?: string | null) => string;
  }

  function loadUtils(): PublicWorksheetUtilsExports {
    const compiled = transformFileSync(path.join(__dirname, 'utils.ts'), {
      babelrc: false,
      plugins: ['@babel/plugin-transform-modules-commonjs'],
    });
    assert.ok(compiled?.code);
    const mod: { exports: Partial<PublicWorksheetUtilsExports> } = { exports: {} };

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
      return {};
    };

    new Function('module', 'exports', 'require', compiled.code)(mod, mod.exports, localRequire);
    return mod.exports as PublicWorksheetUtilsExports;
  }

  const { getAfterSubmitJumpUrl, sanitizeRedirectUrl } = loadUtils();

  const fillData = [
    { controlId: 'order_no', value: 'ORD-42' },
    { controlId: 'user_name', value: 'Alice' },
    { controlId: 'empty_field', value: '' },
    { controlId: 'discount', value: '50%' },
    { controlId: 'note', value: 'a&b=1#top' },
    { controlId: 'slug', value: '50% off/deal' },
    { controlId: 'legacy_url', value: 'https://legacy.example.com/done' },
    { controlId: 'evil_js', value: 'javascript:alert(1)' },
    { controlId: 'evil_data', value: 'data:text/html,<script>alert(1)</script>' },
  ];

  // Basic redirect & real empty control replacement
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
      { action: 2, content: JSON.stringify({ value: 'https://shop.example.com/pay?empty=$empty_field$' }) },
      fillData,
    ),
    'https://shop.example.com/pay?empty=',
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

  // Preserve literal '$' AND non-control '$24$' tokens verbatim while replacing real controls
  assert.equal(
    getAfterSubmitJumpUrl(
      { action: 2, content: JSON.stringify({ value: 'https://shop.example.com/pay?price=$100&order=$order_no$' }) },
      fillData,
    ),
    'https://shop.example.com/pay?price=$100&order=ORD-42',
  );
  assert.equal(
    getAfterSubmitJumpUrl(
      { action: 2, content: JSON.stringify({ value: 'https://shop.example.com/pay?promo=50$&u=$user_name$' }) },
      fillData,
    ),
    'https://shop.example.com/pay?promo=50$&u=Alice',
  );
  assert.equal(
    getAfterSubmitJumpUrl(
      { action: 2, content: JSON.stringify({ value: 'https://shop.example.com/pay?tag=$24$&order=$order_no$' }) },
      fillData,
    ),
    'https://shop.example.com/pay?tag=$24$&order=ORD-42',
  );

  // Component-encode user values in query params and path segments (50%, &, #, /)
  const encodedQueryUrl = getAfterSubmitJumpUrl(
    { action: 2, content: JSON.stringify({ value: 'https://shop.example.com/pay?rate=$discount$&note=$note$' }) },
    fillData,
  );
  assert.equal(encodedQueryUrl, 'https://shop.example.com/pay?rate=50%25&note=a%26b%3D1%23top');

  const encodedPathUrl = getAfterSubmitJumpUrl(
    { action: 2, content: JSON.stringify({ value: 'https://shop.example.com/items/$slug$?note=$note$' }) },
    fillData,
  );
  assert.equal(encodedPathUrl, 'https://shop.example.com/items/50%25%20off%2Fdeal?note=a%26b%3D1%23top');

  // Strict http:/https: protocol validation — block javascript:/data:/vbscript:/relative URLs
  assert.equal(
    getAfterSubmitJumpUrl(
      { action: 2, content: JSON.stringify({ isControl: true, value: { controlId: 'evil_js' } }) },
      fillData,
    ),
    '',
  );
  assert.equal(
    getAfterSubmitJumpUrl(
      { action: 2, content: JSON.stringify({ isControl: true, value: { controlId: 'evil_data' } }) },
      fillData,
    ),
    '',
  );
  assert.equal(
    getAfterSubmitJumpUrl({ action: 2, content: JSON.stringify({ value: '$evil_js$' }) }, fillData),
    '',
  );
  assert.equal(
    getAfterSubmitJumpUrl({ action: 2, content: JSON.stringify({ value: 'JAVASCRIPT:alert(1)' }) }, fillData),
    '',
  );
  assert.equal(sanitizeRedirectUrl('//evil.example.com/phish'), '');
  assert.equal(sanitizeRedirectUrl('http://ok.example.com/a'), 'http://ok.example.com/a');

  // Embedded payment return URL preserves %2F, %26, %25 intact without double-decoding separators
  const preservedPayReturnUrl = sanitizeRedirectUrl(encodedPathUrl);
  assert.equal(preservedPayReturnUrl, 'https://shop.example.com/items/50%25%20off%2Fdeal?note=a%26b%3D1%23top');
  assert.equal(preservedPayReturnUrl.includes('%2F'), true);
  assert.equal(preservedPayReturnUrl.includes('%26'), true);
  assert.equal(preservedPayReturnUrl.includes('%25'), true);

  // PrePayorder dispatches sanitized returnUrl directly without decodeURIComponent
  const prePayOrderSource = fs.readFileSync(
    path.resolve(__dirname, '../Admin/pay/PrePayorder/index.tsx'),
    'utf8',
  );
  assert.match(prePayOrderSource, /sanitizeRedirectUrl\(paySuccessReturnUrl\)/);
  assert.match(prePayOrderSource, /returnUrl:\s*safeReturnUrl/);
  assert.doesNotMatch(prePayOrderSource, /decodeURIComponent\(paySuccessReturnUrl\)/);
  assert.doesNotMatch(prePayOrderSource, /safeDecodeReturnUrl\(/);

  // Verify PublicConfig rejects wrapped empty JSON redirect URLs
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
})();
