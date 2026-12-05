import type { ComponentType, PropsWithChildren } from 'react';
import type { SpecHarness } from '../../../../../../../scripts/spec-harness';

process.env['NODE_ENV'] = 'development';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const React: typeof import('react') = require('react');
const { Window }: typeof import('happy-dom') = require('happy-dom');
const harness: SpecHarness = require('../../../../../../../scripts/spec-harness.ts');

async function main() {
  const browser = new Window();
  const { document } = browser;
  const container = document.createElement('div');
  document.body.append(container);
  Object.assign(globalThis, {
    window: browser,
    document,
    IS_REACT_ACT_ENVIRONMENT: true,
    md: { global: { SysSettings: {}, Account: { accountId: 'account' } } },
    _l: (text: string) => text,
    safeParse: JSON.parse,
  });
  const { createRoot } = require('react-dom/client');
  const code = harness.transformFileSync(path.join(__dirname, 'index.tsx'), {
    plugins: ['@babel/plugin-transform-dynamic-import', '@babel/plugin-transform-modules-commonjs'],
  })?.code;
  assert.ok(code);

  let imports = 0;
  let cleared = 0;
  let closed = 0;
  let botProps: Record<string, unknown> | undefined;
  const PopupWrapper = ({ children, visible, onClose, onClear }: PropsWithChildren<{
    visible: boolean;
    onClose: () => void;
    onClear: () => void;
  }>) => visible ? React.createElement(
    'section', null, children,
    React.createElement('button', { id: 'close', onClick: onClose }),
    React.createElement('button', { id: 'clear', onClick: onClear }),
  ) : null;
  const MobileConfirmPopup = ({ visible, onConfirm }: { visible: boolean; onConfirm: () => void }) =>
    visible ? React.createElement('button', { id: 'confirm', onClick: onConfirm }) : null;
  const AiActionChatBot = React.forwardRef<{ handleClearConversation: () => void }, Record<string, unknown>>(
    (props, ref) => {
      botProps = props;
      React.useImperativeHandle(ref, () => ({ handleClearConversation: () => cleared++ }));
      return React.createElement('article', null, String(props['buttonId']));
    },
  );
  const module = { exports: {} as { default?: ComponentType<Record<string, unknown>> } };
  new Function('module', 'exports', 'require', code)(module, module.exports, (request: string): unknown => {
    if (request === './index.less') return {};
    if (request === 'ming-ui') return { PopupWrapper, MobileConfirmPopup, LoadDiv: () => null };
    if (request === 'ming-ui/components/ErrorBoundary') return React.Fragment;
    if (request === 'src/components/Mingo/modules/AiActionChatBot') {
      imports++;
      return AiActionChatBot;
    }
    return require(request);
  });
  const { default: AiActionButtons } = module.exports;
  assert.ok(AiActionButtons);
  const root = createRoot(container);
  const click = async (selector: string) => {
    const node = container.querySelector<import('happy-dom').HTMLElement>(selector);
    assert.ok(node, selector);
    await React.act(async () => node.click());
  };

  try {
    const props = {
      appId: 'app',
      worksheetId: 'worksheet',
      aiActionBtns: [{ btnId: 'one', name: 'First' }, { btnId: 'two', name: 'Second' }],
      recordInfo: { rowData: '{"rowid":"r"}' },
      closeRecordAction: () => closed++,
    };
    await React.act(async () => root.render(React.createElement(AiActionButtons, props)));
    assert.equal(container.querySelectorAll('.aiActionBtnItem').length, 2);
    assert.equal(imports, 0);
    await click('.aiActionBtnItem');
    assert.equal(imports, 1);
    assert.equal(closed, 1);
    assert.equal(container.querySelector('article')?.textContent, 'one');
    assert.equal(botProps?.['recordId'], 'r');
    assert.equal(botProps?.['conversationId'], 'test-account');
    await click('#clear');
    await click('#confirm');
    assert.equal(cleared, 1);
    await click('#close');
    assert.equal(container.querySelector('article'), null);
    await click('.aiActionBtnItem + .aiActionBtnItem');
    assert.equal(imports, 1);
    assert.equal(container.querySelector('article')?.textContent, 'two');
  } finally {
    await React.act(async () => root.unmount());
    await browser.close();
  }
  console.log('H5 AI action: cold render, first and repeated open, parameters, clear and close passed');
}

main().catch(error => { console.error(error); process.exitCode = 1; });
