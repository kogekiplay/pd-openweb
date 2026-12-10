const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { jsxRuntimeFrom, transformFileSync } = require('../../../../scripts/spec-harness.ts');

interface VNode {
  type: unknown;
  props: Record<string, unknown>;
  children: unknown[];
}

const createElement = (type: unknown, props: Record<string, unknown> | null, ...children: unknown[]): VNode => ({
  type,
  props: props || {},
  children,
});

interface ConfirmConfig {
  description: VNode;
  onOk: () => Promise<void>;
  onCancel: (isOkBtn?: boolean) => void;
}

function loadCaptcha(captchaType = 1) {
  let lastConfig: ConfirmConfig | null = null;
  let closeCalls = 0;
  let loads = 0;
  let failLoad = false;
  const alerts: string[] = [];

  (globalThis as Record<string, unknown>)['_l'] = (s: string) => s;
  (globalThis as Record<string, unknown>)['alert'] = (msg: string) => alerts.push(msg);
  (globalThis as Record<string, unknown>)['__api_server__'] = { main: 'https://api.example.com/' };
  (globalThis as Record<string, unknown>)['md'] = {
    global: {
      getCaptchaType: () => captchaType,
      Config: { CaptchaAppId: '12345' },
    },
  };
  (globalThis as Record<string, unknown>)['window'] = {
    getCurrentLang: () => 'zh-Hans',
    TencentCaptcha: class {
      show() { }
    },
  };

  const mod: { exports: Record<string, unknown> } = { exports: {} };
  const transformed = transformFileSync(path.join(__dirname, 'index.tsx'), {
    plugins: ['@babel/plugin-transform-dynamic-import', '@babel/plugin-transform-modules-commonjs'],
  });
  assert.ok(transformed && typeof transformed.code === 'string');

  const localRequire = (req: string): unknown => {
    if (req === 'react') {
      return {
        Fragment: 'Fragment',
        createRef: () => ({ current: null }),
        createElement,
      };
    }
    if (req === 'react/jsx-runtime') return jsxRuntimeFrom(createElement, 'Fragment');
    if (req === 'ming-ui/components/Dialog') {
      loads += 1;
      if (failLoad) throw new Error('Offline');
      return {
        __esModule: true,
        default: {
          confirm: (cfg: ConfirmConfig) => {
            lastConfig = cfg;
            // Mirror Dialog.confirm's real close behavior which invokes onCancel(isOkBtn)
            return (isOkBtn?: boolean) => {
              closeCalls += 1;
              cfg.onCancel(isOkBtn);
            };
          },
        },
      };
    }
    if (req === 'src/utils/common') {
      return { generateRandomPassword: () => 'RANDSTR123456789' };
    }
    if (req.endsWith('.less')) return {};
    return require(req);
  };

  // eslint-disable-next-line no-new-func
  new Function('module', 'exports', 'require', transformed.code)(mod, mod.exports, localRequire);

  return {
    captcha: mod.exports['default'] as (cb: (res: unknown) => void, onCancel: () => void) => void,
    getConfig: () => lastConfig,
    getCloseCalls: () => closeCalls,
    getLoads: () => loads,
    failNextLoad: (fail: boolean) => { failLoad = fail; },
    alerts,
  };
}

async function run() {
  const flush = () => new Promise(resolve => setImmediate(resolve));
  // 1. OK submit calls callback once and NEVER calls onCancel even when Dialog.confirm calls onCancel(true)
  {
    const { captcha, getConfig } = loadCaptcha(1);
    const results: unknown[] = [];
    let cancels = 0;
    captcha(
      res => results.push(res),
      () => {
        cancels += 1;
      },
    );
    assert.equal(getConfig(), null, 'Wait for the real close handle before rendering');
    await flush();
    const cfg = getConfig();
    assert.ok(cfg);
    const inputNode = cfg.description.children[0] as VNode;
    const inputRef = inputNode.props['ref'] as { current: { value: string } | null };
    inputRef.current = { value: 'AB12' };

    await cfg.onOk();
    // Simulate Dialog.confirm's post-OK close triggering onCancel(true)
    cfg.onCancel(true);

    assert.deepEqual(results, [{ ret: 0, ticket: 'AB12', randstr: 'RANDSTR123456789' }]);
    assert.equal(cancels, 0, 'Successful submit must NOT call onCancel');
  }

  // 2. Enter submit calls callback once, closes dialog, and does NOT call onCancel
  {
    const { captcha, getConfig, getCloseCalls } = loadCaptcha(1);
    const results: unknown[] = [];
    let cancels = 0;
    captcha(
      res => results.push(res),
      () => {
        cancels += 1;
      },
    );
    await flush();
    const cfg = getConfig();
    assert.ok(cfg);
    const inputNode = cfg.description.children[0] as VNode;
    const inputRef = inputNode.props['ref'] as { current: { value: string } | null };
    inputRef.current = { value: 'XY99' };

    const onKeyDown = inputNode.props['onKeyDown'] as (e: Record<string, unknown>) => void;
    onKeyDown({
      key: 'Enter',
      repeat: false,
      defaultPrevented: false,
      nativeEvent: { isComposing: false },
      preventDefault: () => {},
      stopPropagation: () => {},
    });
    await new Promise(resolve => setTimeout(resolve, 0));

    assert.deepEqual(results, [{ ret: 0, ticket: 'XY99', randstr: 'RANDSTR123456789' }]);
    assert.equal(getCloseCalls(), 1);
    assert.equal(cancels, 0);
  }

  // 3. Genuine cancel calls onCancel strictly once (even if Dialog.confirm invokes onCancel twice)
  {
    const { captcha, getConfig } = loadCaptcha(1);
    let cancels = 0;
    captcha(
      () => {},
      () => {
        cancels += 1;
      },
    );
    await flush();
    const cfg = getConfig();
    assert.ok(cfg);
    cfg.onCancel(false);
    cfg.onCancel(false);
    assert.equal(cancels, 1);
  }

  // 4. Empty input rejects without marking submitted so user can still cancel
  {
    const { captcha, getConfig, alerts } = loadCaptcha(1);
    let cancels = 0;
    captcha(
      () => {},
      () => {
        cancels += 1;
      },
    );
    await flush();
    const cfg = getConfig();
    assert.ok(cfg);
    const inputNode = cfg.description.children[0] as VNode;
    const inputRef = inputNode.props['ref'] as { current: { value: string } | null };
    inputRef.current = { value: '   ' };

    await assert.rejects(() => cfg.onOk());
    assert.equal(alerts.length, 1);
    cfg.onCancel(false);
    assert.equal(cancels, 1);
  }
  {
    const { captcha, getConfig, getLoads, failNextLoad, alerts } = loadCaptcha(1);
    let cancels = 0;
    const onCancel = () => { cancels += 1; };
    assert.equal(getLoads(), 0);
    failNextLoad(true);
    captcha(() => assert.fail('Failed import cannot submit'), onCancel);
    await flush();
    assert.deepEqual([getConfig(), getLoads(), cancels, alerts.length], [null, 1, 1, 1]);
    failNextLoad(false);
    captcha(() => {}, onCancel);
    await flush();
    assert.ok(getConfig());
    assert.equal(getLoads(), 2);
    assert.equal(cancels, 1);
  }
  {
    const { captcha, getLoads, getConfig } = loadCaptcha(2);
    captcha(() => {}, () => assert.fail('Tencent stub booted successfully'));
    await flush();
    assert.equal(getLoads(), 0, 'Tencent captcha must not load the image Dialog');
    assert.equal(getConfig(), null);
  }

  console.log('captcha spec passed');
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
