import type { HTMLElement, IKeyboardEventInit, IMouseEventInit } from 'happy-dom';
import type { ComponentType, ReactNode } from 'react';
import type { SpecHarness } from '../../../../../scripts/spec-harness';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { Window }: typeof import('happy-dom') = require('happy-dom');
const React: typeof import('react') = require('react');
const harness: SpecHarness = require('../../../../../scripts/spec-harness.ts');

function loadBatchOperate() {
  const code = harness.transformFileSync(path.join(__dirname, 'BatchOperate.tsx'), {
    plugins: ['@babel/plugin-transform-modules-commonjs'],
  })?.code;
  assert.ok(code);

  const stub = () => null;
  const stubs: Record<string, unknown> = {
    'ming-ui': { Icon: stub },
    'ming-ui/antd-components': { Tooltip: ({ children }: { children: ReactNode }) => children },
    'pages/FormSet/config.js': { permitList: {} },
    'pages/FormSet/util.js': { isOpenPermit: () => false },
    'utils/retryableComponent': () => stub,
    'components/Animations/DropMotion': ({ visible, children }: { visible: boolean; children: ReactNode }) =>
      visible ? children : null,
    'redux/actions/util': { canEditApp: () => false, canEditData: () => false },
    './PrintList': stub,
  };
  const loaded = { exports: {} as { default: ComponentType<Record<string, unknown>> } };
  new Function('module', 'exports', 'require', code)(loaded, loaded.exports, (request: string) => {
    const key = request.replace(/^(?:src|worksheet)\//, '');
    if (Object.hasOwn(stubs, key)) return stubs[key];
    if (key !== request || request.startsWith('.') || request.startsWith('ming-ui/')) return {};
    return require(request);
  });
  return loaded.exports.default;
}

async function main() {
  const browser = new Window();
  const doc = browser.document;
  Object.assign(globalThis, {
    window: browser,
    document: doc,
    Element: browser.Element,
    HTMLElement: browser.HTMLElement,
    IS_REACT_ACT_ENVIRONMENT: true,
    _l: (text: string) => text,
  });

  doc.body.innerHTML = `
    <div class="worksheetSheet" id="sheet">
      <div id="toolbar"></div>
      <div class="sheetViewTable">
        <div class="main-center" tabindex="0">
          <div class="cell rowIsEmpty"><span></span></div>
          <div class="cell emptyRow"></div>
          <div class="cell emptyForResize placeholder"></div>
          <div class="cell" id="data-cell"><span>record</span></div>
          <div class="cell emptyForResize" id="data-resize"></div>
          <div class="scroll-x"><span></span></div>
          <div class="scroll-y"><span></span></div>
          <div class="quickFilterWrap"><span></span></div>
          <input />
          <div contenteditable="true" tabindex="0"></div>
          <span id="selectable-text">Selectable text</span>
        </div>
      </div>
    </div>
    <div class="worksheetSheet" id="other-sheet">
      <div class="sheetViewTable"><div class="main-center"></div></div>
    </div>
  `;
  function get(selector: string): HTMLElement {
    const node = doc.querySelector<HTMLElement>(selector);
    assert.ok(node, `Missing fixture ${selector}`);
    return node;
  }

  const BatchOperate = loadBatchOperate();
  const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
  const root = createRoot(get('#toolbar') as unknown as Parameters<typeof createRoot>[0]);
  let clears = 0;
  const rows = [{ rowid: 'row-1' }, { rowid: 'row-2' }];
  const props = {
    rows,
    selectedRows: rows,
    selectedLength: rows.length,
    permission: { canEdit: true },
    worksheetInfo: { entityName: '记录' },
    clearSelect: () => clears++,
  };

  const blank = get('#sheet .main-center');
  const mouse = (target: HTMLElement, type: 'mousedown' | 'click', options: IMouseEventInit = {}) =>
    target.dispatchEvent(new browser.MouseEvent(type, { bubbles: true, cancelable: true, ...options }));
  const click = (target: HTMLElement) => {
    mouse(target, 'mousedown');
    mouse(target, 'click');
  };
  const keyDown = (target: HTMLElement, key = 'Escape', options: IKeyboardEventInit = {}) =>
    target.dispatchEvent(new browser.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...options }));
  const expectClears = (expected: number, action: () => unknown, message: string) => {
    const before = clears;
    action();
    assert.equal(clears - before, expected, message);
  };
  const addOverlay = (className: string) => {
    const overlay = doc.createElement('div');
    overlay.className = className;
    doc.body.append(overlay);
    return overlay;
  };

  try {
    await React.act(async () => root.render(React.createElement(BatchOperate, props)));

    expectClears(1, () => click(blank), 'Main-center canvas clears selection');
    for (const selector of ['.cell.rowIsEmpty span', '.cell.emptyRow', '.cell.emptyForResize.placeholder']) {
      expectClears(1, () => click(get(selector)), `${selector} clears selection`);
    }
    for (const selector of [
      '#data-cell span',
      '#data-resize',
      '.scroll-x span',
      '.scroll-y span',
      '.batchOperateCon',
      '.quickFilterWrap span',
      '#other-sheet .main-center',
    ]) {
      expectClears(0, () => click(get(selector)), `${selector} preserves selection`);
    }

    const menu = addOverlay('rc-trigger-popup');
    doc.addEventListener('mousedown', () => menu.classList.add('rc-trigger-popup-hidden'), { once: true });
    expectClears(0, () => click(blank), 'The first click only dismisses the open menu');
    assert.ok(menu.classList.contains('rc-trigger-popup-hidden'));
    expectClears(1, () => click(blank), 'The next click clears selection');
    const tooltip = addOverlay('ant-tooltip');
    expectClears(1, () => click(blank), 'A hover tooltip does not block blank dismissal');
    tooltip.remove();

    expectClears(0, () => {
      mouse(blank, 'mousedown', { clientX: 2 });
      mouse(blank, 'click', { clientX: 8 });
    }, 'Dragging more than 5px preserves selection');
    const range = doc.createRange();
    range.selectNodeContents(get('#selectable-text'));
    const selection = browser.getSelection();
    assert.ok(selection);
    selection.addRange(range);
    assert.equal(selection.toString(), 'Selectable text');
    expectClears(0, () => click(blank), 'A text selection prevents dismissal');
    selection.removeAllRanges();

    const clearButton = get('.clearSelectBtn');
    assert.equal(clearButton.getAttribute('aria-label'), '取消选择');
    assert.equal(clearButton.getAttribute('role'), 'button');
    assert.equal(clearButton.tabIndex, 0);
    expectClears(1, () => click(clearButton), 'The clear button clears selection once');
    for (const key of ['Enter', ' ']) {
      expectClears(1, () => assert.equal(keyDown(clearButton, key), false), 'The clear button is keyboard accessible');
    }

    blank.focus();
    expectClears(1, () => keyDown(blank), 'Escape clears selection');
    expectClears(0, () => keyDown(blank, 'Escape', { isComposing: true }), 'Escape during IME composition is ignored');
    for (const selector of ['input', '[contenteditable]']) {
      const field = get(selector);
      field.focus();
      assert.equal(doc.activeElement, field);
      expectClears(0, () => keyDown(field), 'Escape preserves selection when a field has focus');
    }

    blank.focus();
    const modal = addOverlay('ant-modal-wrap');
    expectClears(0, () => keyDown(blank), 'Escape preserves selection while a modal is visible');
    modal.style.display = 'none';
    expectClears(1, () => keyDown(blank), 'A hidden modal does not block Escape');
    modal.remove();

    const dataCell = get('#data-cell');
    for (const editingClass of ['editing', 'isediting']) {
      dataCell.classList.add(editingClass);
      expectClears(0, () => click(blank), 'Blank clicks preserve selection while a cell is being edited');
      expectClears(0, () => keyDown(blank), 'Escape preserves selection while a cell is being edited');
      dataCell.classList.remove(editingClass);
    }

    await React.act(async () => root.render(null));
    assert.equal(doc.querySelector('.batchOperateCon'), null);
    expectClears(0, () => click(blank), 'Blank clicks are ignored after BatchOperate unmounts');
    expectClears(0, () => keyDown(blank), 'Escape is ignored after BatchOperate unmounts');
  } finally {
    await React.act(async () => root.unmount());
    await browser.happyDOM.close();
  }
}

void main();
