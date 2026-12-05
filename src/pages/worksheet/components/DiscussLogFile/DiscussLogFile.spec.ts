process.env['NODE_ENV'] = 'development';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const { EventEmitter }: typeof import('node:events') = require('node:events');
const React: typeof import('react') = require('react');
const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
const { Window }: typeof import('happy-dom') = require('happy-dom');
const { transformFileSync }: import('../../../../../scripts/spec-harness.ts').SpecHarness = require('../../../../../scripts/spec-harness.ts');
const code = transformFileSync(`${__dirname}/DiscussLogFile.tsx`)?.code;
assert.ok(code?.includes("import('../WorksheetRecordLog/WorksheetRocordLog')"));

const browser = new Window();
Reflect.set(globalThis, 'window', browser);
Reflect.set(globalThis, 'document', browser.document);
Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', true);

test('loads the log on first open and keeps the reload ref behind Suspense', async () => {
  const emitter = new EventEmitter();
  let loads = 0;
  let reloads = 0;
  const target = { exports: {} };
  type Reload = { reload: () => void };
  const Log = React.forwardRef<Reload>((_props, ref) => {
    React.useImperativeHandle(ref, () => ({ reload: () => { reloads++; } }));
    return React.createElement('div', { id: 'record-log' });
  });
  new Function('exports', 'require', 'loadLog', '_l', 'setTimeout', code!.replace("import('../WorksheetRecordLog/WorksheetRocordLog')", 'loadLog()'))(
    target.exports, (request: string) => {
      if (request === 'ming-ui/components/ErrorBoundary') return { wrap: (component: unknown) => component };
      if (request === 'src/utils/common') return { emitter, getRequest: () => ({}) };
      if (request === './utils') return {
        hasHiddenTabsChanged: () => false,
        formatDiscussTabText: (text: string) => text,
        shouldLoadRecordDiscussionCount: () => false,
        shouldReloadDiscussionCountOnTabClick: () => false,
      };
      if (request === './WorkSheetComment' || request === './PayLog') return () => null;
      if (request === 'src/api/discussion' || request.endsWith('.less')) return {};
      return require(request);
    }, () => { loads++; return Promise.resolve({ default: Log }); }, (text: string) => text, () => {},
  );
  const container = browser.document.createElement('div');
  browser.document.body.appendChild(container);
  const root = createRoot(container as unknown as HTMLElement);
  const Discuss = (target.exports as { default: import('react').ComponentType<{ forReacordDiscussion: boolean; hiddenTabs: string[] }> }).default;
  await React.act(async () => root.render(React.createElement(Discuss, { forReacordDiscussion: true, hiddenTabs: ['approval', 'workflow', 'pay'] })));
  assert.equal(loads, 0);
  await React.act(async () => container.querySelector<import('happy-dom').HTMLElement>('.tab2')!.click());
  assert.equal(loads, 1);
  assert.ok(container.querySelector('#record-log'));
  emitter.emit('RELOAD_RECORD_INFO_LOG');
  assert.equal(reloads, 1);
  await React.act(async () => root.unmount());
  assert.equal(emitter.listenerCount('RELOAD_RECORD_INFO_LOG'), 0);
  container.remove();
});
