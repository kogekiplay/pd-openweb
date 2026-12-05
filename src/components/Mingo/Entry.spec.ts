import type { SpecHarness } from '../../../scripts/spec-harness';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const React: typeof import('react') = require('react');
const { renderToString }: typeof import('react-dom/server') = require('react-dom/server');
const harness: SpecHarness = require('../../../scripts/spec-harness.ts');

async function main() {
  const compiled = harness.transformFileSync(path.join(__dirname, 'Entry.tsx'), {
    plugins: ['@babel/plugin-transform-dynamic-import', '@babel/plugin-transform-modules-commonjs'],
  });
  assert.ok(compiled?.code);
  const module = { exports: {} };
  const loaded: string[] = [];
  let startTask: ((task: { type: string }) => void) | undefined;
  const mocks: Record<string, unknown> = {
    './ChatBot/enum': { MINGO_TASK_TYPE: { MINGDAO_HELP_ASSISTANT: 'welcome', CREATE_APP_ASSIGNMENT: 'agent' } },
    'ming-ui/components/LoadDiv': () => React.createElement('span', { 'data-loading': true }),
    './ChatBot/components/MingoWelcome': ({ onStartTask }: { onStartTask: typeof startTask }) => {
      startTask = onStartTask;
      return React.createElement('span', { 'data-welcome': true });
    },
    'src/components/Agent': ({ runtime }: { runtime: { autoFocus: boolean } }) =>
      React.createElement('span', { 'data-agent-autofocus': runtime.autoFocus }),
  };
  new Function('module', 'exports', 'require', compiled.code)(module, module.exports, (name: string) => {
    if (!(name in mocks)) return require(name);
    if (name !== './ChatBot/enum' && name !== 'ming-ui/components/LoadDiv') loaded.push(name);
    return mocks[name];
  });
  const { default: Entry } = module.exports as {
    default: import('react').ComponentType<{
      taskType: string;
      updateIsChatting: (value: boolean) => void;
      onUpdateTaskType: (value: string) => void;
    }>;
  };
  const changes: unknown[] = [];
  const render = (taskType: string) => renderToString(React.createElement(Entry, {
    taskType,
    updateIsChatting: (value: boolean) => changes.push(value),
    onUpdateTaskType: (value: string) => changes.push(value),
  }));
  const settle = () => new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(loaded, []);
  assert.match(render('welcome'), /data-loading/);
  await settle();
  assert.match(render('welcome'), /data-welcome/);
  assert.deepEqual(loaded, ['./ChatBot/components/MingoWelcome']);
  assert.ok(startTask);
  startTask({ type: 'agent' });
  assert.deepEqual(changes, [true, 'agent']);
  assert.match(render('agent'), /data-loading/);
  await settle();
  assert.match(render('agent'), /data-agent-autofocus="true"/);
  assert.deepEqual(loaded, ['./ChatBot/components/MingoWelcome', 'src/components/Agent']);
}

main().catch(error => { console.error(error); process.exitCode = 1; });
