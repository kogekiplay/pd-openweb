import type { SpecHarness } from '../../../../../scripts/spec-harness';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { EventEmitter }: typeof import('node:events') = require('node:events');
const harness: SpecHarness = require('../../../../../scripts/spec-harness.ts');
const socket = new EventEmitter();
const replacement = new EventEmitter();
const windowStub = { IM: { socket }, isNewTab: () => false };
const mdStub = { global: { Config: { pushUniqueId: '' } } };
const alerts: unknown[] = [];
const emitted: unknown[] = [];
const stubs: Record<string, unknown> = {
  './retainSocketEvent': require('./retainSocketEvent.ts'),
  './modalMessage': () => {},
  'src/pages/workflow/WorkflowSettings/History/config': { FLOW_FAIL_REASON: {} },
  'src/pages/workflow/socket/pushType': require('../../../workflow/socket/pushType.ts'),
  'src/utils/common': {
    emitter: { emit: (...args: unknown[]) => emitted.push(args) },
    equalToLocalPushUniqueId: (id: string) => id === mdStub.global.Config.pushUniqueId,
    getDataFromLocalPushUniqueId: () => ({}),
  },
  'src/utils/project': { compatibleMDJS: (_channel: string, _data: unknown, fallback: () => void) => fallback() },
};
const load = (filename: string) => {
  const code = harness.transformFileSync(path.join(__dirname, filename))?.code;
  assert.ok(code);
  const moduleLike = { exports: {} };
  new Function('module', 'exports', 'require', 'window', 'md', '_l', 'alert', code)(
    moduleLike, moduleLike.exports,
    (request: string) => stubs[request] ?? (request.startsWith('src/') ? {} : require(request)),
    windowStub, mdStub, (text: string) => text, (message: unknown) => alerts.push(message),
  );
  return (moduleLike.exports as { default: () => (() => void) | undefined }).default;
};
const subscribePush = load('workflowPushSoket.ts');
const subscribeWorkflow = load('customBtnWorkflow.ts');
let peerPushes = 0;
let peerWorkflows = 0;
const peerPush = () => { peerPushes++; };
const peerWorkflow = () => { peerWorkflows++; };
socket.on('workflow_push', peerPush);
socket.on('workflow', peerWorkflow);
const leaveList = subscribePush()!;
const token = mdStub.global.Config.pushUniqueId;
assert.ok(token);
const leaveRecord = subscribePush()!;
const leaveRecordAction = subscribeWorkflow()!;
const leaveProcessFooter = subscribeWorkflow()!;
assert.equal(mdStub.global.Config.pushUniqueId, token);
assert.deepEqual([socket.listenerCount('workflow_push'), socket.listenerCount('workflow')], [2, 2]);
socket.emit('workflow_push', { 1: { pushUniqueId: token, content: 'push', duration: 1 } });
socket.emit('workflow', { pushUniqueId: token, status: 2, type: 1, worksheetId: 'sheet', rowId: 'row' });
assert.deepEqual([alerts.length, emitted.length, peerPushes, peerWorkflows], [2, 2, 1, 1]);
leaveList();
leaveList();
leaveRecordAction();
assert.deepEqual([socket.listenerCount('workflow_push'), socket.listenerCount('workflow')], [2, 2]);
windowStub.IM.socket = replacement;
const leaveReplacement = subscribePush()!;
const leaveReplacementWorkflow = subscribeWorkflow()!;
leaveRecord();
leaveProcessFooter();
assert.deepEqual(socket.listeners('workflow_push'), [peerPush]);
assert.deepEqual(socket.listeners('workflow'), [peerWorkflow]);
assert.deepEqual([replacement.listenerCount('workflow_push'), replacement.listenerCount('workflow')], [1, 1]);
leaveReplacement();
leaveReplacementWorkflow();
assert.deepEqual([replacement.listenerCount('workflow_push'), replacement.listenerCount('workflow')], [0, 0]);
windowStub.IM.socket = socket;
subscribePush()!();
subscribeWorkflow()!();
assert.deepEqual([socket.listenerCount('workflow_push'), socket.listenerCount('workflow')], [1, 1]);
