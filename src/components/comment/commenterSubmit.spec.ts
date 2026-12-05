import type { Deferred } from '../../../scripts/spec-fixtures/deferred';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { test }: typeof import('node:test') = require('node:test');
const {
  transformFileSync,
}: import('../../../scripts/spec-harness').SpecHarness = require('../../../scripts/spec-harness.ts');
const { deferred }: { deferred: <T>() => Deferred<T> } = require('../../../scripts/spec-fixtures/deferred.ts');

const tick = () => new Promise<void>(resolve => setImmediate(resolve));

test('a pending comment keeps its clicked record, reply, attachments and draft key', async () => {
  const compiled = transformFileSync(path.join(__dirname, 'commenter.tsx'));
  assert.ok(compiled?.code);
  const module = { exports: {} };
  const requests: Record<string, unknown>[] = [];
  const submit = deferred<{ code: 1; data: string }>();
  const draft = new Map([
    ['commenter-A', 'draft A'],
    ['commenter-B', 'draft B'],
  ]);
  const delivered: string[] = [];
  let text = 'draft A';
  let focus = 0;
  let resets = 0;
  let readText: ((value: string) => void) | undefined;
  const textarea = {
    val: (callback: (value: string) => void) => {
      readText = callback;
    },
    reset: () => {
      resets++;
    },
  };
  const $ = () => ({
    val: () => text,
    focus: () => {
      focus++;
    },
  });
  const modules: Record<string, unknown> = {
    'src/api/discussion': {
      addDiscussion: (params: Record<string, unknown>) => {
        requests.push(params);
        return submit.promise;
      },
    },
    'src/utils/common': { generateRandomPassword: () => 'id' },
    './config': { SOURCE_TYPE: { POST: 1, WORKSHEETROW: 2 }, AT_ALL_TEXT: {} },
  };
  new Function('module', 'exports', 'require', '$', '_l', 'md', 'window', compiled.code)(
    module,
    module.exports,
    (name: string) =>
      modules[name] ??
      (['react', 'react-redux', 'react/jsx-runtime', 'prop-types', 'lodash', 'classnames'].includes(name)
        ? require(name)
        : {}),
    $,
    (value: string) => value,
    { global: { Account: {}, SysSettings: {} } },
    { localStorage: { getItem: draft.get.bind(draft), removeItem: draft.delete.bind(draft) } },
  );
  type Props = {
    sourceId: string;
    storageId: string;
    replyId: string;
    sourceType: number;
    onSubmit: (result: string) => void;
  };
  type Commenter = {
    props: Props;
    state: Record<string, unknown>;
    textarea: typeof textarea;
    setState(patch: object): void;
    handleSubmit(): boolean | undefined;
  };
  const { default: Commenter } = module.exports as { default: new (props: Props) => Commenter };
  const instance = new Commenter({
    sourceId: 'A',
    storageId: 'A',
    replyId: 'reply-A',
    sourceType: 2,
    onSubmit: result => delivered.push('A:' + result),
  });
  instance.setState = patch => {
    instance.state = { ...instance.state, ...patch };
  };
  instance.textarea = textarea;
  instance.state['attachmentData'] = [{ id: 'attachment-A' }];
  instance.handleSubmit();
  assert.equal(instance.handleSubmit(), false);
  instance.props = {
    ...instance.props,
    sourceId: 'B',
    storageId: 'B',
    replyId: 'reply-B',
    onSubmit: () => assert.fail('B received A comment'),
  };
  instance.state['attachmentData'] = [{ id: 'attachment-B' }];
  text = 'draft B';
  assert.ok(readText);
  readText('draft A');
  await tick();
  assert.equal(requests.length, 1);
  assert.equal(requests[0]?.['sourceId'], 'A');
  assert.equal(requests[0]?.['replyId'], 'reply-A');
  assert.equal(requests[0]?.['message'], 'draft A');
  assert.equal(requests[0]?.['attachments'], '[{"id":"attachment-A"}]');
  submit.resolve({ code: 1, data: 'saved' });
  await tick();
  assert.deepEqual(delivered, ['A:saved']);
  assert.deepEqual([...draft], [['commenter-B', 'draft B']]);
  assert.equal(focus, 0);
  assert.equal(resets, 0);
  assert.equal(instance.state['disabled'], false);
  assert.deepEqual(instance.state['attachmentData'], [{ id: 'attachment-B' }]);
});
