const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { execFileSync } = require('node:child_process');
const { relative } = require('node:path');
const { ROOT, transformSync } = require('../../../../../../../scripts/spec-harness.ts');

const filename = __filename.replace('.wave19.spec.ts', '.tsx');
const revision = process.env['WAVE19_BASE'];
const source = revision
  ? execFileSync('git', ['show', `${revision}:${relative(ROOT, filename)}`], { cwd: ROOT, encoding: 'utf8' })
  : readFileSync(filename, 'utf8');
const code = transformSync(source, { filename }).code;

function load(modules: Record<string, unknown>, globals: Record<string, unknown> = {}) {
  const exports: Record<string, unknown> = {};
  new Function('require', 'exports', ...Object.keys(globals), code)(
    (name: string) => {
      if (!Object.hasOwn(modules, name)) throw new Error(`Unexpected import: ${name}`);
      return modules[name];
    },
    exports,
    ...Object.values(globals),
  );
  return exports;
}

const { Window } = require('happy-dom');
const browser = new Window();
interface SidebarInstance {
  taskList: unknown;
  componentDidMount: () => void;
  componentWillUnmount?: () => void;
}

const config = { scrollingEle: '' };
const { default: GanttSideBar } = load({
  react: require('react'),
  'react/jsx-runtime': require('react/jsx-runtime'),
  classnames: require('classnames'),
  './config': config,
}, { document: browser.document, HTMLElement: browser.HTMLElement }) as {
  default: new (props: object) => SidebarInstance;
};

async function main() {
  try {
    const graph = browser.document.createElement('div');
    graph.className = 'graphWrap';
    browser.document.body.append(graph);
    const writes: number[] = [];
    Object.defineProperty(graph, 'scrollTop', { set: (value: number) => { writes.push(value); } });

    const taskList = browser.document.createElement('div');
    taskList.className = 'taskListWrap';
    const sidebar = new GanttSideBar({});
    sidebar.taskList = taskList;
    sidebar.componentDidMount();
    taskList.dispatchEvent(new browser.Event('mouseover'));
    taskList.scrollTop = 20;
    taskList.dispatchEvent(new browser.Event('scroll'));
    assert.deepEqual(writes, [20]);

    sidebar.taskList = null;
    sidebar.componentWillUnmount?.();
    taskList.scrollTop = 50;
    taskList.dispatchEvent(new browser.Event('scroll'));
    assert.deepEqual(writes, [20], 'Detached sidebar still wrote to the graph');
    config.scrollingEle = 'graphWrap';
    taskList.dispatchEvent(new browser.Event('mouseover'));
    assert.equal(config.scrollingEle, 'graphWrap');
  } finally {
    await browser.happyDOM.close();
  }
}

main().then(
  () => console.log('Wave 19 regression passed'),
  error => {
    console.error(error);
    process.exitCode = 1;
  },
);
