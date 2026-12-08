import type { ComponentType } from 'react';
import type { SpecHarness } from '../../../../../../../scripts/spec-harness';

process.env['NODE_ENV'] = 'development';
const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const { act, createElement: h }: typeof import('react') = require('react');
const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
const { Window }: typeof import('happy-dom') = require('happy-dom');
const { transformFileSync }: SpecHarness = require('../../../../../../../scripts/spec-harness.ts');

type Control = { controlId: string; row?: number };
test('the first business field saves at row zero and a subsequent field follows the last valid business row', async t => {
  const browser = new Window();
  const host = browser.document.createElement('div');
  browser.document.body.append(host);
  Object.assign(globalThis, { window: browser, document: browser.document, IS_REACT_ACT_ENVIRONMENT: true });
  const root = createRoot(host as unknown as Parameters<typeof createRoot>[0]);
  t.after(async () => {
    await act(() => root.unmount());
    await browser.happyDOM.close();
  });

  const submitted: Array<{ worksheetId: string; controls: Array<{ row: number }> }> = [];
  const added: Control[][] = [];
  const stubs: Record<string, unknown> = {
    'styled-components': { div: () => 'div' },
    'ming-ui': { Dialog: ({ onOk }: { onOk(): void }) => h('button', { onClick: onOk }, '确定') },
    uuid: { v4: () => 'temp' },
    'src/api/worksheet': {
      addWorksheetControls: async (body: (typeof submitted)[number]) => {
        submitted.push(body);
        return { msg: 'saved:success' };
      },
    },
    'src/pages/widgetConfig/config/widget': { DEFAULT_DATA: { DATE: {} }, SYS: ['ctime'] },
    'src/pages/widgetConfig/util': { enumWidgetType: { DATE: 15 } },
    'src/pages/widgetConfig/widgetSetting/components/WidgetBase': () => null,
    './index.less': {},
  };
  const code = transformFileSync(`${__dirname}/AddControlDiaLog.tsx`)?.code;
  assert.ok(code);
  const exportsObject = {};
  new Function('require', 'exports', '_l', code)(
    (name: string) => stubs[name] ?? require(name),
    exportsObject,
    (text: string) => text,
  );
  const { default: AddControl } = exportsObject as {
    default: ComponentType<{
      controls: Control[];
      worksheetId: string;
      enumType: string;
      visible: boolean;
      onAdd(controls: Control[]): void;
      setVisible(value: boolean): void;
    }>;
  };

  const systemFields = [{ controlId: 'ctime', row: 99 }];
  for (const controls of [
    systemFields,
    [
      ...systemFields,
      { controlId: 'valid', row: 3 },
      { controlId: 'missing' },
      { controlId: 'invalid', row: Infinity },
    ],
  ]) {
    await act(() =>
      root.render(
        h(AddControl, {
          controls,
          worksheetId: 'sheet',
          enumType: 'DATE',
          visible: true,
          onAdd: value => added.push(value),
          setVisible: () => {},
        }),
      ),
    );
    await act(async () => {
      const button = host.querySelector('button');
      assert.ok(button);
      button.click();
    });
  }
  assert.deepEqual(
    submitted.map(body => body.controls[0]?.row),
    [0, 4],
  );
  assert.deepEqual(JSON.parse(JSON.stringify(submitted)), submitted);
  assert.deepEqual(
    added.map(controls => controls.at(-1)?.row),
    [0, 4],
  );
  assert.deepEqual(
    added.map(controls => controls.at(-1)?.controlId),
    ['saved', 'saved'],
  );
});
