import type { SpecHarness } from '../../../../scripts/spec-harness';

/** Exercise the real share-folder methods and scroll binding with controllable API responses. */
const assert: typeof import('node:assert/strict') = require('node:assert/strict');

const { transformFileSync }: SpecHarness = require('../../../../scripts/spec-harness.ts');

const compiled = transformFileSync('src/pages/kc/folderShare/index.tsx');
assert.ok(compiled?.code);
const run = new Function('require', '$', '_l', 'md', 'location', 'window', compiled.code);

interface Row {
  id: string;
  name: string;
  type: number;
}
interface Page {
  list: Row[];
  totalCount: number;
  position: { pathNodeId: string; pathNodeName: string }[];
}
interface Query {
  parentId: string;
  skip: number;
  limit: number;
  shareFolderId: string;
  rootType: number;
}
interface Folder {
  data: { currentFolderId: string; list: Row[]; listCount: number; page: number; isLoadingMore: boolean };
  openFolder(id: string): Promise<boolean>;
}

function page(id: string, totalCount: number, rowId = `${id}-row`): Page {
  return {
    list: [{ id: rowId, name: rowId, type: 0 }],
    totalCount,
    position: [{ pathNodeId: id, pathNodeName: `${id}-path` }],
  };
}

const flush = () => new Promise<void>(resolve => setImmediate(resolve));

async function fixture() {
  const requests: { query: Query; resolve: (page: Page) => void; reject: (error: Error) => void }[] = [];
  const attached = new Set<Element>();
  const handlers = new Map<string, () => void>();
  const hashHandlers: (() => void)[] = [];
  const selectors = new Map<string, Element>();

  class Element {
    htmlContent = '';
    readonly key: string;
    constructor(key: string) {
      this.key = key;
    }
    find(name: string) {
      if (name === '#loadingCon')
        return [...attached].find(node => node.key.includes('id="loadingCon"')) ?? new Element(name);
      return $(name);
    }
    on(event: string, selector: string | (() => void), listener?: () => void) {
      handlers.set(`${this.key}:${event}`, typeof selector === 'function' ? selector : listener!);
      return this;
    }
    height() {
      return 100;
    }
    scrollTop() {
      return 100;
    }
    width() {
      return this.key === '.path' ? 300 : 50;
    }
    map(callback: (index: number, node: Element) => number) {
      return [callback(0, this)];
    }
    append(node: Element) {
      attached.add(node);
    }
    remove() {
      attached.delete(this);
    }
    show() {
      return this;
    }
    hide() {
      return this;
    }
    html(value: string | Element) {
      this.htmlContent = typeof value === 'string' ? value : value.key;
    }
    text(value: string) {
      this.htmlContent = value;
    }
  }
  function $(key: string | Element): Element {
    if (key instanceof Element) return key;
    if (key.startsWith('<')) return new Element(key);
    if (!selectors.has(key)) selectors.set(key, new Element(key));
    return selectors.get(key)!;
  }
  const root = { id: 'root', name: 'root', type: 1 };
  const win: {
    hello?: Folder;
    location: { hash: string };
    addEventListener: (event: string, handler: () => void) => void;
  } = {
    location: { hash: '' },
    addEventListener: (event, handler) => {
      if (event === 'hashchange') hashHandlers.push(handler);
    },
  };
  const modules: Record<string, unknown> = {
    dot: {
      template:
        (template: string) =>
        ({ node }: { node: Row }) =>
          template === 'row' ? node.id : 'frame',
    },
    lodash: require('lodash'),
    'query-string': { parse: (query: string) => Object.fromEntries(new URLSearchParams(query)) },
    'ming-ui': {},
    'src/api/share': { getShareFolder: () => Promise.resolve({ node: root, active: true }) },
    'src/api/shareFolder': {
      getNodesByShareFolderId(query: Query) {
        return new Promise<Page>((resolve, reject) => requests.push({ query, resolve, reject }));
      },
    },
    'src/common/preall': () => {},
    'src/components/kc/saveToKnowledge/saveToKnowledge': {},
    'src/components/previewAttachments/previewAttachments': {},
    'src/utils/common': { browserIsMobile: () => true, getClassNameByExt: () => '' },
    'src/utils/defineMethods': () => (methods: object) => methods,
    'src/utils/expression': { fileIsPicture: () => false },
    'src/utils/loadDivHtml': { loadDivHtml: 'spinner' },
    '../shareMobile/shareMobile': {},
    './tpl/fileItem.html': 'row',
    './tpl/frame.html': 'frame',
    './css/style.less': '',
    'react/jsx-runtime': require('react/jsx-runtime'),
  };
  run(
    (name: string) => {
      assert.ok(Object.hasOwn(modules, name), name);
      return modules[name];
    },
    $,
    (message: string) => message,
    { global: {} },
    { search: '', hash: '', pathname: '/apps/kcshareFolder/share' },
    win,
  );
  await flush();
  assert.ok(win.hello);
  return {
    folder: win.hello,
    requests,
    path: () => $('.path').htmlContent,
    rendered: () => $('.fileList').htmlContent,
    spinnerCount: () => [...attached].filter(node => node.key.includes('id="loadingCon"')).length,
    scroll: () => handlers.get('.shareFolderCon .main:scroll')!.call($('.shareFolderCon .main')),
    openRoot: () => {
      win.location.hash = '#folderId=';
      hashHandlers[0]!();
    },
  };
}

async function main() {
  const fixture1 = await fixture();
  const { folder, requests } = fixture1;
  const earlier = folder.openFolder('A');
  const later = folder.openFolder('B');
  assert.deepEqual(
    requests.map(({ query }) => query.parentId),
    ['A', 'B'],
  );
  requests[1]!.resolve(page('B', 9));
  assert.equal(await later, true);
  requests[0]!.resolve(page('A', 3));
  assert.equal(await earlier, false);
  assert.equal(folder.data.currentFolderId, 'B');
  assert.deepEqual(
    folder.data.list.map(row => row.id),
    ['B-row'],
  );
  assert.equal(folder.data.listCount, 9);
  assert.equal(fixture1.rendered(), 'B-row');
  assert.match(fixture1.path(), /#folderId=B">B-path/);
  assert.doesNotMatch(fixture1.path(), /A-path/);

  fixture1.scroll();
  assert.equal(requests.length, 3);
  assert.equal(fixture1.spinnerCount(), 1);
  assert.equal(folder.data.isLoadingMore, true);
  requests[2]!.reject(new Error('fixture page failed'));
  await flush();
  assert.equal(folder.data.page, 0);
  assert.equal(folder.data.isLoadingMore, false);
  assert.equal(fixture1.spinnerCount(), 0);
  fixture1.scroll();
  assert.equal(requests.length, 4);
  assert.deepEqual(requests[3]!.query, requests[2]!.query);
  assert.deepEqual(requests[3]!.query, { parentId: 'B', skip: 20, limit: 20, shareFolderId: 'root', rootType: 3 });
  requests[3]!.resolve(page('B', 9, 'B-next'));
  await flush();
  assert.equal(folder.data.page, 1);
  assert.equal(folder.data.isLoadingMore, false);
  assert.equal(fixture1.spinnerCount(), 0);
  assert.deepEqual(
    folder.data.list.map(row => row.id),
    ['B-row', 'B-next'],
  );

  fixture1.scroll();
  const next = folder.openFolder('C');
  requests[5]!.resolve(page('C', 5));
  assert.equal(await next, true);
  fixture1.scroll();
  requests[4]!.resolve(page('B', 15, 'obsolete'));
  await flush();
  assert.equal(folder.data.isLoadingMore, true, 'stale page cannot release the current lock');
  assert.equal(fixture1.spinnerCount(), 1);
  assert.equal(folder.data.listCount, 5);
  assert.deepEqual(
    folder.data.list.map(row => row.id),
    ['C-row'],
  );
  requests[6]!.resolve(page('C', 5, 'C-next'));
  await flush();
  assert.equal(folder.data.page, 1);

  const stale = folder.openFolder('D');
  fixture1.openRoot();
  requests[7]!.resolve(page('D', 2));
  assert.equal(await stale, false);
  assert.equal(folder.data.currentFolderId, 'root');
  assert.deepEqual(
    folder.data.list.map(row => row.id),
    ['root'],
  );
  assert.equal(fixture1.path(), '全部文件');
  console.log('KC folder navigation and pagination regressions passed');
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
