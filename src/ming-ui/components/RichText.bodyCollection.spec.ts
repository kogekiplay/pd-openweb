const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { transformFileSync } = require('../../../scripts/spec-harness.ts');

interface MockNode {
  parentNode: MockNode | null;
  children: MockNode[];
  isConnected: boolean;
  className: string;
  style: { props: Record<string, string>; setProperty: (k: string, v: string) => void };
  ownerDocument?: MockDoc;
  closest?: (selector: string) => MockNode | null;
  appendChild: (child: MockNode) => MockNode;
  remove: () => void;
}

interface MockWindow {
  scrollX: number;
  scrollY: number;
  listeners: Record<string, Array<() => void>>;
  addEventListener: (type: string, fn: () => void) => void;
  removeEventListener: (type: string, fn: () => void) => void;
}

interface MockDoc {
  defaultView: MockWindow;
  createElement: () => MockNode;
}

function makeNode(doc?: MockDoc): MockNode {
  const node: MockNode = {
    parentNode: null,
    children: [],
    isConnected: true,
    className: '',
    style: {
      props: {},
      setProperty(k: string, v: string) {
        this.props[k] = v;
      },
    },
    ...(doc ? { ownerDocument: doc } : {}),
    appendChild(child: MockNode) {
      if (child.parentNode) {
        child.parentNode.children = child.parentNode.children.filter(c => c !== child);
      }
      child.parentNode = node;
      node.children.push(child);
      return child;
    },
    remove() {
      if (node.parentNode) {
        node.parentNode.children = node.parentNode.children.filter(c => c !== node);
        node.parentNode = null;
      }
    },
  };
  return node;
}

function loadMountBodyCollection() {
  const mod: { exports: Record<string, unknown> } = { exports: {} };
  const transformed = transformFileSync(path.join(__dirname, 'RichText.tsx'), {
    plugins: ['@babel/plugin-transform-modules-commonjs'],
  });
  assert.ok(transformed && typeof transformed.code === 'string');

  const localRequire = (req: string): unknown => {
    if (req === 'ming-ui/components/AutoSize') return (c: unknown) => c;
    if (req === 'src/utils/common') return { getToken: () => Promise.resolve([]) };
    if (req === 'src/utils/commonRequestBoundary') return { requireFileToken: (x: unknown) => x };
    if (req === 'src/utils/expression') return {};
    if (req === 'src/utils/services/file/uploadError') return { getUploadError: () => null };
    if (req === './richTextUtils') return { preventWidgetResizeRedrawRecursion: () => {} };
    if (req.endsWith('.less')) return {};
    if (req === 'styled-components') return { default: { div: () => () => null }, div: () => () => null };
    return require(req);
  };

  // eslint-disable-next-line no-new-func
  new Function('module', 'exports', 'require', transformed.code)(mod, mod.exports, localRequire);
  return mod.exports['mountBodyCollectionInDialog'] as (args: {
    bodyCollectionContainer?: MockNode | null;
    editorRoot?: MockNode | null;
  }) => () => void;
}

const mountBodyCollectionInDialog = loadMountBodyCollection();

const mockWin: MockWindow = {
  scrollX: 12,
  scrollY: 48,
  listeners: {},
  addEventListener(type, fn) {
    this.listeners[type] = this.listeners[type] || [];
    this.listeners[type]?.push(fn);
  },
  removeEventListener(type, fn) {
    this.listeners[type] = (this.listeners[type] || []).filter(item => item !== fn);
  },
};
const mockDoc: MockDoc = {
  defaultView: mockWin,
  createElement: () => makeNode(mockDoc),
};

const body = makeNode(mockDoc);
const ckBodyCollection = makeNode(mockDoc);
body.appendChild(ckBodyCollection);

const dialog = makeNode(mockDoc);
const editorRoot = makeNode(mockDoc);
editorRoot.closest = selector => (selector === '[role="dialog"][aria-modal="true"]' ? dialog : null);

// 1. Inside dialog: moves bodyCollectionContainer into dialog host and syncs scroll offset
const cleanup = mountBodyCollectionInDialog({
  bodyCollectionContainer: ckBodyCollection,
  editorRoot,
});

assert.equal(dialog.children.length, 1);
const host = dialog.children[0];
assert.ok(host);
assert.equal(host.className, 'mdRichTextBodyCollectionHost');
assert.equal(ckBodyCollection.parentNode, host);
assert.equal(host.style.props['--md-rich-text-body-collection-offset-x'], '-12px');
assert.equal(host.style.props['--md-rich-text-body-collection-offset-y'], '-48px');
assert.equal(mockWin.listeners['scroll']?.length, 1);

// Scroll updates CSS variables
mockWin.scrollY = 120;
mockWin.listeners['scroll']?.[0]?.();
assert.equal(host.style.props['--md-rich-text-body-collection-offset-y'], '-120px');

// 2. Cleanup restores container to original parent, removes host & scroll listener (idempotent)
cleanup();
cleanup();
assert.equal(ckBodyCollection.parentNode, body);
assert.equal(dialog.children.length, 0);
assert.equal(mockWin.listeners['scroll']?.length, 0);

// 3. Outside dialog: leaves bodyCollectionContainer untouched
const outsideRoot = makeNode(mockDoc);
outsideRoot.closest = () => null;
const noopCleanup = mountBodyCollectionInDialog({
  bodyCollectionContainer: ckBodyCollection,
  editorRoot: outsideRoot,
});
assert.equal(ckBodyCollection.parentNode, body);
noopCleanup();
assert.equal(ckBodyCollection.parentNode, body);

console.log('RichText mountBodyCollectionInDialog spec passed');
