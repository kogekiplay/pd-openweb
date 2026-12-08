import type { ComponentType, ReactNode } from 'react';
import type { HTMLButtonElement } from 'happy-dom';
import type { SpecHarness } from '../../../../../../scripts/spec-harness';

process.env['NODE_ENV'] = 'development';
const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const { act, createElement: h }: typeof import('react') = require('react');
const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
const { Window }: typeof import('happy-dom') = require('happy-dom');
const { deferred, transformFileSync }: SpecHarness = require('../../../../../../scripts/spec-harness.ts');

type Condition = { controlId: string };
type Config = { isFilter: boolean; filterConditions: Condition[] };

test('only the current filter can initialize an untouched configuration', async t => {
  const browser = new Window();
  const host = browser.document.createElement('div');
  browser.document.body.append(host);
  Object.assign(globalThis, { window: browser, document: browser.document, IS_REACT_ACT_ENVIRONMENT: true });
  const root = createRoot(host as unknown as Parameters<typeof createRoot>[0]);
  t.after(async () => {
    await act(() => root.unmount());
    await browser.happyDOM.close();
  });

  const requests = new Map<string, ReturnType<typeof deferred<{ items: Condition[] }>>>();
  const writes: Array<[string, string | undefined]> = [];
  const stubs: Record<string, unknown> = {
    antd: { Checkbox: () => null },
    'ming-ui': {
      Dialog: ({ children, onOk }: { children: ReactNode; onOk(): void }) =>
        h('section', null, children, h('button', { onClick: onOk, id: 'save' }, '确定')),
    },
    'src/api/worksheet': {
      getWorksheetFilterById: ({ filterId }: { filterId: string }) => {
        const request = deferred<{ items: Condition[] }>();
        requests.set(filterId, request);
        return request.promise;
      },
    },
    'src/pages/FormSet/components/columnRules/config': { filterData: () => [] },
    'src/pages/widgetConfig/widgetSetting/components/FilterData/FilterItemTexts': () => null,
    'src/pages/worksheet/common/WorkSheetFilter/common/FilterConfig': ({
      onConditionsChange,
    }: {
      onConditionsChange(conditions: Condition[]): void;
    }) => h('button', { id: 'edit', onClick: () => onConditionsChange([{ controlId: 'user-choice' }]) }, '编辑'),
  };
  const code = transformFileSync(`${__dirname}/FilterData.tsx`)?.code;
  assert.ok(code);
  const exportsObject = {};
  new Function('require', 'exports', '_l', code)(
    (name: string) => stubs[name] ?? require(name),
    exportsObject,
    (text: string) => text,
  );
  const { default: FilterData } = exportsObject as {
    default: ComponentType<{
      controls: unknown[];
      config: Config;
      filterId: string;
      onChangeConfig(config: Config): void;
    }>;
  };
  const render = (filterId: string, filterConditions: Condition[] = []) =>
    act(() =>
      root.render(
        h(FilterData, {
          controls: [],
          config: { isFilter: true, filterConditions },
          filterId,
          onChangeConfig: data => writes.push([filterId, data.filterConditions[0]?.controlId]),
        }),
      ),
    );
  const resolve = (id: string, controlId: string) =>
    act(async () => {
      const request = requests.get(id);
      assert.ok(request);
      request.resolve({ items: [{ controlId }] });
    });

  await render('A');
  await render('B');
  await resolve('B', 'b');
  await resolve('A', 'a');
  assert.deepEqual(writes, [['B', 'b']]);

  await render('edited');
  await render('edited', [{ controlId: 'already-saved' }]);
  await resolve('edited', 'stale');
  assert.deepEqual(writes, [['B', 'b']]);

  await render('draft');
  await act(() => host.querySelector<HTMLButtonElement>('button#edit')?.click());
  await resolve('draft', 'stale-draft');
  assert.deepEqual(writes, [['B', 'b']]);
  await act(() => host.querySelector<HTMLButtonElement>('button#save')?.click());
  assert.deepEqual(writes, [
    ['B', 'b'],
    ['draft', 'user-choice'],
  ]);

  await render('unmounted');
  await act(() => root.render(null));
  await resolve('unmounted', 'late');
  assert.deepEqual(writes, [
    ['B', 'b'],
    ['draft', 'user-choice'],
  ]);
});
