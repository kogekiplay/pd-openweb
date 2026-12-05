process.env['NODE_ENV'] = 'development';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { createRequire }: typeof import('node:module') = require('node:module');
const { test }: typeof import('node:test') = require('node:test');
const { Window }: typeof import('happy-dom') = require('happy-dom');
const {
  ROOT,
  transformFileSync,
}: import('../../../../scripts/spec-harness').SpecHarness = require('../../../../scripts/spec-harness.ts');

const browser = new Window();
Object.assign(globalThis, {
  window: browser,
  self: browser,
  document: browser.document,
  HTMLElement: browser.HTMLElement,
  SVGElement: browser.SVGElement,
  getComputedStyle: browser.getComputedStyle.bind(browser),
  requestAnimationFrame: browser.requestAnimationFrame.bind(browser),
  cancelAnimationFrame: browser.cancelAnimationFrame.bind(browser),
  IS_REACT_ACT_ENVIRONMENT: true,
});
const { act }: typeof import('react') = require('react');
const mobile = path.join(path.dirname(require.resolve('antd-mobile/package.json')), 'es');
const modules = new Map<string, object>();
const styles = new Set<string>();
const renderer = path.join(mobile, 'utils/unstable-render.js');

// Load the actual ESM subpaths with Webpack's adapter alias. Only CSS and the
// desktop alert branch are supplied by this fixture.
function load(file: string): object {
  const loaded = modules.get(file);
  if (loaded) return loaded;
  const code = transformFileSync(file)?.code;
  assert.ok(code, file);
  const moduleLike = { exports: {} };
  modules.set(file, moduleLike.exports);
  const resolve = createRequire(file);
  new Function('module', 'exports', 'require', code)(moduleLike, moduleLike.exports, (request: string) => {
    const product = file.startsWith(mobile + path.sep);
    if (product && request.endsWith('.css')) {
      styles.add(resolve.resolve(request));
      return {};
    }
    if (product && request.startsWith('.')) return load(resolve.resolve(request));
    if (request === 'antd') return { message: {} };
    if (request === 'src/utils/common') return { browserIsMobile: () => true };
    if (request === 'antd-mobile/cjs/utils/unstable-render.js') return load(renderer);
    if (request === 'src/common/theme/antdMobileReact19') {
      return load(path.join(ROOT, 'src/common/theme/antdMobileReact19.ts'));
    }
    if (request.startsWith('antd-mobile/es/')) return load(resolve.resolve(request));
    assert.notEqual(request, 'antd-mobile', 'Product alert cannot use the aggregate factory');
    return resolve(request);
  });
  modules.set(file, moduleLike.exports);
  return moduleLike.exports;
}

test('ESM Toast, Dialog and ActionSheet use React 19 roots for 20 consecutive rounds', async t => {
  const errors = t.mock.method(console, 'error', () => {});
  const { antAlert, destroyAlert } = load(path.join(__dirname, 'index.tsx')) as {
    antAlert: (options: { msg: string; duration: number }) => unknown;
    destroyAlert: () => void;
  };
  assert.ok(styles.has(path.join(mobile, 'global/global.css')));
  const { default: Toast } = load(
    path.join(mobile, 'components/toast/index.js'),
  ) as typeof import('antd-mobile/es/components/toast');
  const { default: Dialog } = load(
    path.join(mobile, 'components/dialog/index.js'),
  ) as typeof import('antd-mobile/es/components/dialog');
  const { default: ActionSheet } = load(
    path.join(mobile, 'components/action-sheet/index.js'),
  ) as typeof import('antd-mobile/es/components/action-sheet');
  const { reduceMotion, restoreMotion } = load(path.join(mobile, 'utils/reduce-and-restore-motion.js')) as {
    reduceMotion: () => void;
    restoreMotion: () => void;
  };
  const toast = t.mock.method(Toast, 'show');
  const clear = t.mock.method(Toast, 'clear');
  reduceMotion();
  t.after(async () => {
    restoreMotion();
    await browser.happyDOM.close();
  });

  const body = browser.document.body;
  for (let round = 1; round <= 20; round++) {
    let confirmation!: Promise<boolean>;
    let sheet!: ReturnType<typeof ActionSheet.show>;
    await act(() => {
      const controller = antAlert({ msg: `Toast ${round}`, duration: 0 });
      assert.equal(controller, toast.mock.calls.at(-1)?.result);
      assert.equal(typeof controller, 'object');
      confirmation = Dialog.confirm({ content: `Dialog ${round}`, confirmText: 'Yes', cancelText: 'No' });
      sheet = ActionSheet.show({ actions: [{ key: 'row', text: `Action ${round}` }] });
    });
    assert.equal(body.querySelector('.adm-toast-main')?.textContent, `Toast ${round}`);
    assert.equal(body.querySelector('.adm-dialog-content')?.textContent, `Dialog ${round}`);
    assert.equal(body.querySelector('.adm-action-sheet-button-item-name')?.textContent, `Action ${round}`);
    const confirm = round % 2 === 1;
    const button = [...body.querySelectorAll('button')].find(node => node.textContent === (confirm ? 'Yes' : 'No'));
    assert.ok(button);
    await act(async () => {
      button.click();
      const before = clear.mock.callCount();
      destroyAlert();
      assert.equal(clear.mock.callCount(), before + 1);
      await sheet.close();
    });
    assert.equal(await confirmation, confirm);
    assert.equal(body.childNodes.length, 0, `Round ${round} released every popup container`);
  }
  assert.deepEqual(
    errors.mock.calls.map(call => call.arguments),
    [],
  );
});
