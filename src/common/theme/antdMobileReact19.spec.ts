const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const { Window }: typeof import('happy-dom') = require('happy-dom');

// Load React and antd-mobile after setting up the DOM. Only the CSS loader is stubbed.
process.env['NODE_ENV'] = 'development';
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
require.extensions['.css'] = () => {};

const { act, createElement, useEffect, version }: typeof import('react') = require('react');
const reactDom: typeof import('react-dom') = require('react-dom');
const {
  ActionSheet,
  Dialog,
  Toast,
  reduceMotion,
  restoreMotion,
  unstableSetRender,
}: typeof import('antd-mobile') = require('antd-mobile');
const cjsRenderer: typeof import('antd-mobile/cjs/utils/unstable-render.js') = require('antd-mobile/cjs/utils/unstable-render.js');
type Cleanup = ReturnType<ReturnType<typeof unstableSetRender>>;

test('antd-mobile uses React 19 roots for imperative popups', { timeout: 10000 }, async t => {
  const errors = t.mock.method(console, 'error', () => {});
  assert.match(version, /^19\./);
  assert.equal(reactDom.version, version);
  assert.equal(Object.hasOwn(reactDom, 'unmountComponentAtNode'), false);
  assert.equal(unstableSetRender, cjsRenderer.unstableSetRender);

  const legacyRender = unstableSetRender();
  const { installAntdMobileReact19 }: { installAntdMobileReact19(): void } = require('./antdMobileReact19.ts');
  const render = unstableSetRender();
  assert.notEqual(render, legacyRender);
  const setter = t.mock.method(cjsRenderer, 'unstableSetRender');
  installAntdMobileReact19();
  installAntdMobileReact19();
  assert.ok(
    setter.mock.calls.every(call => call.arguments.length === 0),
    'Repeated installation must not register again',
  );
  setter.mock.restore();
  assert.equal(unstableSetRender(), render);

  t.after(async () => {
    restoreMotion();
    await browser.happyDOM.close();
  });
  reduceMotion();

  await t.test('reuses a root and ignores stale or duplicate cleanup', async () => {
    const container = document.createElement('div');
    let mounts = 0;
    let unmounts = 0;
    function Content({ text }: { text: string }) {
      useEffect(() => {
        mounts += 1;
        return () => {
          unmounts += 1;
        };
      }, []);
      return createElement('span', null, text);
    }

    let closeFirst: Cleanup;
    await act(() => {
      closeFirst = render(createElement(Content, { text: 'First render' }), container);
    });
    assert.equal(container.textContent, 'First render');

    let closeSecond: Cleanup;
    await act(async () => {
      const pending = closeFirst();
      assert.equal(container.textContent, 'First render', 'Unmount must wait a microtask');
      closeSecond = render(createElement(Content, { text: 'Updated render' }), container);
      await pending;
    });
    assert.equal(container.textContent, 'Updated render');
    assert.equal(mounts, 1);
    assert.equal(unmounts, 0);

    await act(async () => {
      await Promise.all([closeSecond(), closeSecond()]);
    });
    assert.equal(container.childNodes.length, 0);
    assert.equal(unmounts, 1);

    let closeThird: Cleanup;
    await act(() => {
      closeThird = render(createElement(Content, { text: 'Fresh root' }), container);
    });
    assert.equal(container.textContent, 'Fresh root');
    assert.equal(mounts, 2);
    await act(closeThird);
    assert.equal(container.childNodes.length, 0);
    assert.equal(unmounts, 2);
  });

  await t.test('opens and closes Toast, Dialog and ActionSheet for 20 rounds', async () => {
    const body = browser.document.body;
    for (let round = 1; round <= 20; round += 1) {
      let confirmation: Promise<boolean>;
      let sheet: ReturnType<typeof ActionSheet.show>;
      await act(() => {
        Toast.show({ content: `Toast ${round}`, duration: 0 });
        confirmation = Dialog.confirm({
          content: `Dialog ${round}`,
          confirmText: 'Confirm dialog',
          cancelText: 'Cancel dialog',
        });
        sheet = ActionSheet.show({ actions: [{ key: 'action', text: `Action ${round}` }] });
      });

      assert.equal(
        [...body.children].filter(node => node.className === '').length,
        3,
        `Round ${round} React containers`,
      );
      assert.equal(body.querySelector('.adm-toast-main')?.textContent, `Toast ${round}`);
      assert.equal(body.querySelector('.adm-dialog-content')?.textContent, `Dialog ${round}`);
      assert.equal(body.querySelector('.adm-action-sheet-button-item-name')?.textContent, `Action ${round}`);

      const confirmed = round % 2 === 1;
      const button = [...body.querySelectorAll('button')].find(
        node => node.textContent === (confirmed ? 'Confirm dialog' : 'Cancel dialog'),
      );
      assert.ok(button, `Round ${round} dialog action`);
      await act(async () => {
        button.click();
        Toast.clear();
        await sheet.close();
      });
      assert.equal(await confirmation, confirmed);
      assert.equal(body.childNodes.length, 0, `Round ${round} must release every popup container`);
    }
  });

  assert.deepEqual(
    errors.mock.calls.map(call => call.arguments),
    [],
    'React and antd-mobile must report no errors during render or unmount',
  );
});
