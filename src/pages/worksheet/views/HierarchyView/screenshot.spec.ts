const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { readFileSync }: typeof import('node:fs') = require('node:fs');
const { Window }: typeof import('happy-dom') = require('happy-dom');
const ts: typeof import('typescript') = require('typescript');
const source = ts.createSourceFile(
  'index.tsx',
  readFileSync(`${__dirname}/index.tsx`, 'utf8'),
  ts.ScriptTarget.Latest,
  true,
);
let screenshot: import('typescript').Expression | undefined;
function visit(node: import('typescript').Node) {
  if (ts.isVariableDeclaration(node) && node.name.getText(source) === 'genScreenshot') screenshot = node.initializer;
  ts.forEachChild(node, visit);
}
visit(source);
assert.ok(screenshot);
const code = ts.transpileModule(`return ${screenshot.getText(source)};`, {
  compilerOptions: { target: ts.ScriptTarget.ES2022 },
}).outputText;

async function run() {
  const window = new Window();
  const { document } = window;
  const wrap = document.createElement('div');
  wrap.style.backgroundColor = 'rgb(18, 19, 20)';
  document.body.append(wrap);
  const downloads: string[] = [];
  const failures: unknown[] = [];
  const logs: unknown[] = [];
  let reject = true;
  const exporter = {
    async toBlob(clone: typeof wrap, options: { bgcolor: string }) {
      assert.notEqual(clone, wrap);
      assert.equal(clone.parentNode, document.body);
      assert.equal(options.bgcolor, 'rgb(18, 19, 20)');
      await Promise.resolve();
      if (reject) throw new Error('rasterizer failed');
      return 'blob';
    },
  };
  const generate = new Function(
    '$wrapRef',
    'document',
    'view',
    'domtoimage',
    'getComputedStyle',
    'saveAs',
    'alert',
    '_l',
    'console',
    code,
  )(
    { current: wrap },
    document,
    { name: 'Hierarchy' },
    exporter,
    window.getComputedStyle.bind(window),
    (blob: string, name: string) => {
      assert.equal(blob, 'blob');
      downloads.push(name);
    },
    (message: unknown) => failures.push(message),
    (text: string) => text,
    { log: (message: unknown) => logs.push(message) },
  ) as () => Promise<void>;
  for (let attempt = 0; attempt < 20; attempt++) {
    await generate();
    assert.equal(document.body.children.length, 1);
  }
  assert.equal(failures.length, 20);
  assert.ok(logs.every(log => log instanceof Error && log.message === 'rasterizer failed'));
  reject = false;
  await generate();
  assert.deepEqual(downloads, ['Hierarchy.png']);
  assert.equal(document.body.children.length, 1);
}
void run();
