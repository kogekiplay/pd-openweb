import type { ReactElement } from 'react';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const { transformFileSync }: import('../../../scripts/spec-harness').SpecHarness = require('../../../scripts/spec-harness.ts');
const { Window }: typeof import('happy-dom') = require('happy-dom');
process.env['NODE_ENV'] = 'development';
const { act, createElement }: typeof import('react') = require('react');

interface PaymentOptions {
  worksheetId?: string;
  rowId: string;
  orderId?: string;
  paymentModule: number;
  payNow?: boolean;
  isPaySuccessAddRecord?: boolean;
  payFinished?: (result: { amount: number; orderId: string; isSuccess: boolean; onCancel: () => void }) => void;
  onUpdateSuccess?: (update: { orderStatus: number; onCancel: () => void }) => void;
}

test('public forms load the payment chunk only for an order and keep the original completion callbacks', async () => {
  const opened: PaymentOptions[] = [];
  const alerts: unknown[][] = [];
  const requests: string[] = [];
  let loadFails = true;
  function load(file: string, imports: Record<string, unknown> = {}) {
    const code = transformFileSync(`${__dirname}/${file}`, {
      plugins: ['@babel/plugin-transform-dynamic-import', '@babel/plugin-transform-modules-commonjs'],
    })?.code;
    assert.ok(code);
    const module = { exports: {} };
    new Function('module', 'exports', 'require', 'window', 'safeParse', '_l', 'alert', code)(
      module,
      module.exports,
      (name: string) => {
        if (Object.hasOwn(imports, name)) return imports[name];
        if (name === 'ming-ui') return { Dialog: () => null };
        if (name === 'src/utils/retryableComponent') return () => () => null;
        if (name === '../Admin/pay/PrePayorder') {
          requests.push('payment');
          if (loadFails) throw new Error('chunk unavailable');
          return { handlePrePayOrder: (options: PaymentOptions) => opened.push(options) };
        }
        if (name === '../invoice/ApplyInvoiceBtn') {
          requests.push('invoice');
          return () => createElement('span', { 'data-invoice-button': true });
        }
        return /^(?:ming-ui|worksheet|src\/|\.)/.test(name) ? {} : require(name);
      },
      Object.assign(new EventTarget(), { location: { search: '' }, parent: { postMessage() {} } }),
      () => ({}),
      (value: string) => value,
      (...args: unknown[]) => alerts.push(args),
    );
    return module.exports;
  }

  const payment = load('payment.tsx') as {
    openPublicWorksheetPayment: (options: PaymentOptions) => Promise<void>;
    PublicInvoiceButton: (props: {
      className: string;
      orderInfo: { orderId?: string; orderStatus: number };
      isOpenInvoice?: boolean;
    }) => ReactElement | null;
  };
  const { default: PublicWorksheet } = load('PublicWorksheet.tsx', {
    './payment': payment,
    './enum': { FILL_STATUS: { NORMAL: 'normal', COMPLETED: 'complete' } },
    './utils': { getAfterSubmitJumpUrl: () => '' },
    'src/utils/common': { getRequest: () => ({}) },
  }) as {
    default: new (props: object) => {
      state: Record<string, unknown>;
      setState: (next: object) => void;
      notifyParentSubmitted: () => void;
      onSubmit: (result: object, data: unknown[], success: () => void) => Promise<void> | undefined;
    };
  };
  const page = new PublicWorksheet({});
  page.state['publicWorksheetInfo'] = { worksheetId: 'sheet' };
  page.state['status'] = 'normal';
  page.setState = next => Object.assign(page.state, next);
  const submitted: string[] = [];
  page.notifyParentSubmitted = () => { submitted.push('parent'); };
  const form = [{ value: 'typed' }];
  const finish = () => { submitted.push('cleared draft'); };
  const order = {
    isPayOrder: true, rowId: 'row', isAtOncePayment: true, isPaySuccessAddRecord: true, isOpenInvoice: true,
  };
  assert.deepEqual(requests, []);
  assert.equal(page.onSubmit({ ...order, rowId: undefined }, form, finish), undefined);
  assert.deepEqual(requests, []);

  await page.onSubmit(order, form, finish);
  assert.deepEqual(alerts, [['加载失败，请稍后重试', 2]]);
  assert.deepEqual(submitted, []);
  assert.equal(page.state['status'], 'normal');

  loadFails = false;
  const pending = page.onSubmit(order, form, finish);
  assert.equal(opened.length, 0);
  await pending;
  const first = opened[0];
  assert.ok(first?.payFinished);
  assert.deepEqual(
    [first.worksheetId, first.rowId, first.paymentModule, first.payNow, first.isPaySuccessAddRecord],
    ['sheet', 'row', 1, true, true],
  );
  const outcome = { amount: 100, orderId: 'order', onCancel: () => { submitted.push('closed'); } };
  first.payFinished({ ...outcome, isSuccess: false });
  assert.deepEqual(submitted, []);
  first.payFinished({ ...outcome, isSuccess: true });
  assert.deepEqual(submitted, ['cleared draft', 'parent', 'closed']);
  assert.equal(page.state['status'], 'complete');
  assert.deepEqual(page.state['submitRes'], {
    isPaySuccessAddRecord: true, isOpenInvoice: true, amount: 100, orderId: 'order',
  });

  let finishLoadingPayment: () => void;
  const loadingPayment = new Promise<void>(resolve => { finishLoadingPayment = resolve; });
  let fillRequests = 0;
  const { default: FillWorksheet } = load('FillWorksheet.tsx', {
    'src/utils/common': { browserIsMobile: () => false, getRequest: () => ({}) },
    './action': {
      addWorksheetRow(_args: unknown, done: (error: null, result: typeof order) => void) {
        fillRequests++;
        done(null, order);
      },
    },
  }) as {
    default: new (props: object) => {
      state: Record<string, unknown>;
      setState: (next: object) => void;
      customwidget: { current: unknown };
      onSave: (error: null, args: { data: unknown[] }) => void;
    };
  };
  const fill = new FillWorksheet({ onSubmit: () => loadingPayment });
  fill.customwidget.current = {};
  fill.setState = next => Object.assign(fill.state, next);
  fill.state['submitLoading'] = true;
  fill.onSave(null, { data: form });
  fill.onSave(null, { data: form });
  assert.equal(fillRequests, 1);
  assert.equal(fill.state['submitLoading'], true);
  finishLoadingPayment();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(fill.state['submitLoading'], false);

  const updated: unknown[] = [];
  const update = { orderStatus: 1, onCancel: outcome.onCancel };
  await payment.openPublicWorksheetPayment({
    worksheetId: 'sheet', rowId: 'history', orderId: 'old-order', paymentModule: 1,
    onUpdateSuccess: data => { updated.push(data); },
  });
  assert.equal(opened[1]?.orderId, 'old-order');
  opened[1]?.onUpdateSuccess?.(update);
  assert.deepEqual(updated, [update]);

  const invoice = { className: 'invoice', orderInfo: { orderId: 'order', orderStatus: 1 } };
  assert.equal(payment.PublicInvoiceButton(invoice), null);
  assert.equal(payment.PublicInvoiceButton({ ...invoice, isOpenInvoice: true, orderInfo: { orderStatus: 0 } }), null);
  assert.deepEqual(requests, ['payment', 'payment', 'payment']);
  const browser = new Window();
  Object.assign(globalThis, { window: browser, document: browser.document, IS_REACT_ACT_ENVIRONMENT: true });
  const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
  const root = createRoot(browser.document.body as unknown as Parameters<typeof createRoot>[0]);
  try {
    await act(async () => root.render(createElement(payment.PublicInvoiceButton, { ...invoice, isOpenInvoice: true })));
    assert.ok(browser.document.querySelector('[data-invoice-button]'));
    assert.equal(requests.at(-1), 'invoice');
  } finally {
    await act(() => root.unmount());
    await browser.happyDOM.close();
  }
});
