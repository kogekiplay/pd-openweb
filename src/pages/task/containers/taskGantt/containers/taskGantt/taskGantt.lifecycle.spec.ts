const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test }: typeof import('node:test') = require('node:test');
const { transformSync } = require('@babel/core');

const { EventEmitter } = require('node:events');

const filename = join(__dirname, 'taskGantt.tsx');
const { code } = transformSync(readFileSync(filename, 'utf8'), {
  filename,
  babelrc: false,
  configFile: false,
  presets: ['@babel/preset-typescript', ['@babel/preset-react', { development: false }]],
  plugins: ['@babel/plugin-transform-modules-commonjs'],
})!;

test('unmount removes the Gantt listener and resubscribe timer while keeping the companion listener', t => {
  const socket = new EventEmitter();
  const subscribe = t.mock.fn();
  const companion = t.mock.fn();
  socket.on('subscribe', subscribe);
  socket.on('subscribe message', companion);
  const intervals = new Map<number, () => void>();
  let nextHandle = 0;
  const startInterval = (callback: () => void, ms: number) => {
    assert.equal(ms, 600000);
    intervals.set(++nextHandle, callback);
    return nextHandle;
  };
  const stopInterval = (handle: number) => intervals.delete(handle);
  const config = {};
  const sourceExports = {};
  let taskGanttClass: unknown;
  const localRequire = (id: string) => {
    if (id === 'react') return { Component: class {} };
    if (id === 'react-redux') {
      return { connect: () => (component: unknown) => (taskGanttClass = component) };
    }
    if (id === '../../config/config') return config;
    return {};
  };
  new Function('require', 'exports', 'IM', 'md', 'setInterval', 'clearInterval', code!)(
    localRequire,
    sourceExports,
    { socket },
    { global: { Account: { accountId: 'account' } } },
    startInterval,
    stopInterval,
  );
  const TaskGantt = taskGanttClass as new (props: object) => {
    getSource: () => void;
    componentDidMount: () => void;
    componentWillUnmount?: () => void;
  };
  const gantt = new TaskGantt({ taskConfig: { projectId: 'project', folderId: 'folder' } });
  gantt.getSource = () => {};
  gantt.componentDidMount();
  const mountedListeners = socket.listenerCount('subscribe message');
  assert.equal(intervals.size, 1);
  gantt.componentWillUnmount?.();
  socket.emit('subscribe message', { fid: 'other', id: '', data: [] });
  for (const tick of intervals.values()) tick();
  assert.deepEqual(
    {
      mountedListeners,
      messageListeners: socket.listeners('subscribe message'),
      companionCalls: companion.mock.callCount(),
      timers: intervals.size,
      subscriptions: subscribe.mock.callCount(),
    },
    { mountedListeners: 2, messageListeners: [companion], companionCalls: 1, timers: 0, subscriptions: 1 },
  );
});
