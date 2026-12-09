import type { HTMLElement } from 'happy-dom';
import type { ComponentType, ReactElement } from 'react';
import type { SpecHarness } from '../../scripts/spec-harness';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const fs: typeof import('node:fs') = require('node:fs');
const path: typeof import('node:path') = require('node:path');
const { Window }: typeof import('happy-dom') = require('happy-dom');
const openedChannels: MessageChannel[] = [];
const OriginalMessageChannel = globalThis.MessageChannel;
if (typeof OriginalMessageChannel === 'function') {
  class TrackedMessageChannel extends OriginalMessageChannel {
    constructor() {
      super();
      openedChannels.push(this);
    }
  }
  globalThis.MessageChannel = TrackedMessageChannel;
}

const React: typeof import('react') = require('react');
const { ConfigProvider }: typeof import('antd') = require('antd');
const zhCN = (require('antd/locale/zh_CN') as { default: Record<string, unknown> }).default;
const harness: SpecHarness = require('../../scripts/spec-harness.ts');

function loadTsxModule<T>(absPath: string): T {
  const compiled = harness.transformFileSync(absPath, {
    plugins: ['@babel/plugin-transform-modules-commonjs'],
  });
  assert.ok(compiled?.code, `Failed to transform ${absPath}`);
  const mod: { exports: Record<string, unknown> } = { exports: {} };
  // eslint-disable-next-line no-new-func
  new Function('module', 'exports', 'require', compiled.code)(mod, mod.exports, (request: string) => {
    if (/\.(css|less)$/.test(request)) return {};
    return require(request);
  });
  return mod.exports as unknown as T;
}

const formatL = (text: string, ...args: unknown[]): string =>
  args.reduce<string>((acc, arg, idx) => acc.replace(new RegExp(`%${idx}`, 'g'), String(arg)), text);

interface WorksheetPaginationModule {
  default: ComponentType<Record<string, unknown>>;
  WORKSHEET_PAGE_SIZE_OPTIONS: readonly number[];
  buildWorksheetPageSizeOptions: (pageSize?: number) => number[];
}

interface PaginationWrapModule {
  default: ComponentType<Record<string, unknown>>;
}

async function main() {
  const browser = new Window({ url: 'http://localhost/' });
  const doc = browser.document;

  class ResizeObserverStub {
    observe() {}
    unobserve() {}
    disconnect() {}
  }

  Object.assign(globalThis, {
    window: browser,
    document: doc,
    Element: browser.Element,
    HTMLElement: browser.HTMLElement,
    SVGElement: browser.SVGElement,
    Node: browser.Node,
    DocumentFragment: browser.DocumentFragment,
    MutationObserver: browser.MutationObserver,
    ResizeObserver: ResizeObserverStub,
    getComputedStyle: browser.getComputedStyle.bind(browser),
    requestAnimationFrame: (cb: (time: number) => void) => {
      const id = setTimeout(() => cb(Date.now()), 0);
      id.unref();
      return id;
    },
    cancelAnimationFrame: (id: ReturnType<typeof setTimeout>) => clearTimeout(id),
    IS_REACT_ACT_ENVIRONMENT: true,
    _l: formatL,
  });

  if (typeof (browser as unknown as Record<string, unknown>)['matchMedia'] !== 'function') {
    Object.defineProperty(browser, 'matchMedia', {
      writable: true,
      value: (query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
      }),
    });
  }

  const worksheetPaginationMod = loadTsxModule<WorksheetPaginationModule>(
    path.resolve(__dirname, '../pages/worksheet/components/Pagination.tsx'),
  );
  const WorksheetPagination = worksheetPaginationMod.default;
  const adminPaginationMod = loadTsxModule<PaginationWrapModule>(
    path.resolve(__dirname, '../pages/Admin/components/PaginationWrap.tsx'),
  );
  const AdminPaginationWrap = adminPaginationMod.default;
  const knowledgePaginationMod = loadTsxModule<PaginationWrapModule>(
    path.resolve(
      __dirname,
      '../pages/AppSettings/components/Knowledge/components/KnowledgeDetail/components/KnowledgeSearch/components/Pagination/index.tsx',
    ),
  );
  const KnowledgePagination = knowledgePaginationMod.default;

  const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
  const mountNode = doc.createElement('div');
  doc.body.appendChild(mountNode);
  const root = createRoot(mountNode as unknown as Parameters<typeof createRoot>[0]);

  const renderWithZhCN = async (node: ReactElement) => {
    await React.act(async () => {
      root.render(React.createElement(ConfigProvider, { locale: zhCN as never }, node));
    });
  };

  const click = async (el: HTMLElement) => {
    await React.act(async () => {
      el.dispatchEvent(new browser.MouseEvent('mousedown', { bubbles: true, cancelable: true }));
      el.dispatchEvent(new browser.MouseEvent('mouseup', { bubbles: true, cancelable: true }));
      el.dispatchEvent(new browser.MouseEvent('click', { bubbles: true, cancelable: true }));
    });
  };

  try {
    // 1. 档位合并与排序（默认 9 档 + 自定义 forcePageSize: 15）
    assert.deepEqual(worksheetPaginationMod.buildWorksheetPageSizeOptions(50), [
      20, 25, 30, 50, 100, 200, 500, 1000, 2000,
    ]);
    assert.deepEqual(worksheetPaginationMod.buildWorksheetPageSizeOptions(15), [
      15, 20, 25, 30, 50, 100, 200, 500, 1000, 2000,
    ]);

    // 2. 工作表 Pagination layout="bar"：原生 .ant-pagination + .pagination 保护类 + 共 2036 条 + 条/页 + 跳至/页 + 自定义 15 档位
    await renderWithZhCN(
      React.createElement(WorksheetPagination, {
        layout: 'bar',
        pageIndex: 2,
        pageSize: 15,
        allCount: 2036,
        changePageIndex: () => {},
        changePageSize: () => {},
      }),
    );

    const barRoot = mountNode.querySelector<HTMLElement>('ul.ant-pagination.pagination');
    assert.ok(barRoot, 'layout="bar" 必须渲染原生 ul.ant-pagination 且保留 .pagination 保护类');
    assert.ok(barRoot.textContent.includes('共 2036 条'), `bar 形态应显示共 2036 条，实际: ${barRoot.textContent}`);
    assert.ok(barRoot.textContent.includes('15 条/页'), `自定义 forcePageSize: 15 应显示 15 条/页，实际: ${barRoot.textContent}`);
    assert.ok(barRoot.textContent.includes('跳至'), 'bar 形态应包含跳至');
    assert.ok(barRoot.textContent.includes('页'), 'bar 形态应包含页');

    // 打开条数下拉验证 10 档（含 15）按升序存在
    const sizeSelect = barRoot.querySelector<HTMLElement>('.ant-pagination-options-size-changer');
    assert.ok(sizeSelect, 'bar 形态应渲染条数选择器');
    await click(sizeSelect);
    const optionTexts = [...doc.body.querySelectorAll<HTMLElement>('.ant-select-item-option')].map(el =>
      el.textContent.trim(),
    );
    assert.deepEqual(
      optionTexts,
      [15, 20, 25, 30, 50, 100, 200, 500, 1000, 2000].map(n => `${n} 条/页`),
      '条数下拉选项应包含自定义 15 且与 9 档合并升序排列',
    );
    // 先卸载清理 body 上的弹层
    await React.act(async () => {
      root.render(null);
    });

    // 3. 切换 pageSize 仅触发 changePageSize 1 次，绝不双发 changePageIndex / onPrev / onNext
    const sizeCalls: number[] = [];
    const indexCalls: number[] = [];
    let prevCalls = 0;
    let nextCalls = 0;
    await renderWithZhCN(
      React.createElement(WorksheetPagination, {
        layout: 'bar',
        pageIndex: 2,
        pageSize: 50,
        allCount: 2036,
        changePageSize: (size: number) => sizeCalls.push(size),
        changePageIndex: (page: number) => indexCalls.push(page),
        onPrev: () => {
          prevCalls += 1;
        },
        onNext: () => {
          nextCalls += 1;
        },
      }),
    );

    const barSelect2 = mountNode.querySelector<HTMLElement>('.ant-pagination-options-size-changer');
    assert.ok(barSelect2, '应找到条数选择器');
    await click(barSelect2);
    const opt100 = [...doc.body.querySelectorAll<HTMLElement>('.ant-select-item-option')].find(
      el => el.textContent.trim() === '100 条/页',
    );
    assert.ok(opt100, '应找到 100 条/页 选项');
    await click(opt100);
    assert.deepEqual(sizeCalls, [100], '切换条数必须仅触发 1 次 changePageSize(100)');
    assert.deepEqual(indexCalls, [], '切换条数绝不能双发 changePageIndex');
    assert.equal(prevCalls, 0, '切换条数绝不能误触发 onPrev');
    assert.equal(nextCalls, 0, '切换条数绝不能误触发 onNext');

    // 4. onPrev / onNext / changePageIndex 分发准确
    const prevBtn = mountNode.querySelector<HTMLElement>('.ant-pagination-prev button');
    const nextBtn = mountNode.querySelector<HTMLElement>('.ant-pagination-next button');
    const page5 = mountNode.querySelector<HTMLElement>('.ant-pagination-item-5 a');
    assert.ok(prevBtn && nextBtn && page5, '应存在上一页、下一页与第 5 页按钮');

    await click(prevBtn);
    assert.equal(prevCalls, 1, '点击上一页应触发 onPrev');
    assert.deepEqual(indexCalls, [], '提供 onPrev 时不应重复触发 changePageIndex');

    await click(nextBtn);
    assert.equal(nextCalls, 1, '点击下一页应触发 onNext');
    assert.deepEqual(indexCalls, [], '提供 onNext 时不应重复触发 changePageIndex');

    await click(page5);
    assert.deepEqual(indexCalls, [5], '点击非相邻页码应触发 changePageIndex(5)');

    // 5. 紧凑模式渲染 .ant-pagination-simple.ant-pagination-mini
    await renderWithZhCN(
      React.createElement(WorksheetPagination, {
        pageIndex: 2,
        pageSize: 50,
        allCount: 2036,
        changePageIndex: () => {},
        changePageSize: () => {},
      }),
    );
    const compactRoot = mountNode.querySelector<HTMLElement>(
      'ul.ant-pagination.ant-pagination-simple.ant-pagination-mini.pagination',
    );
    assert.ok(compactRoot, '紧凑模式必须渲染 .ant-pagination-simple.ant-pagination-mini 且带 .pagination');
    assert.ok(compactRoot.textContent.includes('共 2036 条'), '紧凑模式默认应展示总条数');

    await renderWithZhCN(
      React.createElement(WorksheetPagination, {
        pageIndex: 2,
        pageSize: 50,
        allCount: 2036,
        showCount: false,
        changePageIndex: () => {},
      }),
    );
    assert.equal(
      mountNode.querySelector('.ant-pagination-total-text'),
      null,
      'showCount={false} 时不渲染 .ant-pagination-total-text',
    );

    // 6. countForShow: 0 优先于 allCount: 100
    await renderWithZhCN(
      React.createElement(WorksheetPagination, {
        layout: 'bar',
        pageIndex: 1,
        pageSize: 50,
        allCount: 100,
        countForShow: 0,
      }),
    );
    assert.equal(mountNode.querySelector('.ant-pagination'), null, 'countForShow=0 时不渲染分页器');
    const zeroNode = mountNode.querySelector<HTMLElement>('.pagination');
    assert.ok(zeroNode, 'countForShow=0 时根节点仍须保留 .pagination');
    assert.equal(zeroNode.textContent.trim(), '共 0 条');

    // 7. onlyShowCount: 'groupId' 仅显总数
    await renderWithZhCN(
      React.createElement(WorksheetPagination, {
        layout: 'bar',
        pageIndex: 1,
        pageSize: 50,
        allCount: 100,
        onlyShowCount: 'groupId',
      }),
    );
    assert.equal(mountNode.querySelector('.ant-pagination'), null, 'onlyShowCount 为真时不渲染分页器');
    const onlyCountNode = mountNode.querySelector<HTMLElement>('.pagination');
    assert.ok(onlyCountNode, 'onlyShowCount 为真时根节点仍须保留 .pagination');
    assert.equal(onlyCountNode.textContent.trim(), '共 100 条');

    // 8. maxCount 裁剪计数
    await renderWithZhCN(
      React.createElement(WorksheetPagination, {
        pageIndex: 1,
        pageSize: 50,
        allCount: 100,
        maxCount: 50,
      }),
    );
    assert.equal(mountNode.querySelector('.ant-pagination'), null, 'maxCount 为正数时不渲染分页器');
    assert.equal(mountNode.querySelector<HTMLElement>('.pagination')?.textContent.trim(), '共 50 条');

    // 9. abnormalMode: true 不喂假 total={0}，使用原生 Button + Select 且前后页可用
    let abPrev = 0;
    let abNext = 0;
    await renderWithZhCN(
      React.createElement(WorksheetPagination, {
        layout: 'bar',
        abnormalMode: true,
        pageIndex: 2,
        pageSize: 50,
        allCount: 0,
        onPrev: () => {
          abPrev += 1;
        },
        onNext: () => {
          abNext += 1;
        },
      }),
    );
    assert.equal(mountNode.querySelector('.ant-pagination'), null, 'abnormalMode 严禁喂假 total={0} 渲染 .ant-pagination');
    const abRoot = mountNode.querySelector<HTMLElement>('.pagination');
    assert.ok(abRoot, 'abnormalMode 根节点须保留 .pagination');
    assert.ok(abRoot.textContent.includes('第2页'), 'abnormalMode 应显示第2页');
    const abPrevBtn = abRoot.querySelector<HTMLElement>('button[aria-label="上一页"]');
    const abNextBtn = abRoot.querySelector<HTMLElement>('button[aria-label="下一页"]');
    assert.ok(abPrevBtn && abNextBtn, 'abnormalMode 应渲染原生前后页按钮');
    assert.ok(abRoot.querySelector('.ant-select'), 'abnormalMode 且允许切条数时应渲染原生 Antd Select');
    await click(abPrevBtn);
    await click(abNextBtn);
    assert.equal(abPrev, 1, 'abnormalMode 上一页可用');
    assert.equal(abNext, 1, 'abnormalMode 下一页可用');

    // 10. Admin/PaginationWrap 与 KnowledgeSearch/Pagination 渲染原生 .ant-pagination 且默认关闭 showSizeChanger、无手写文字上下页
    for (const [label, Comp] of [
      ['Admin/PaginationWrap', AdminPaginationWrap],
      ['KnowledgeSearch/Pagination', KnowledgePagination],
    ] as const) {
      const pageChanges: number[] = [];
      await renderWithZhCN(
        React.createElement(Comp, {
          total: 200,
          pageIndex: 1,
          pageSize: 50,
          onChange: (page: number) => pageChanges.push(page),
        }),
      );
      const nav = mountNode.querySelector<HTMLElement>('ul.ant-pagination.ant-pagination-center');
      assert.ok(nav, `${label} 必须渲染原生居中 .ant-pagination`);
      assert.equal(
        nav.querySelector('.ant-pagination-options-size-changer'),
        null,
        `${label} 默认必须关闭 showSizeChanger（避免无回调页面出现无效下拉）`,
      );
      const prevEl = nav.querySelector<HTMLElement>('.ant-pagination-prev');
      const nextEl = nav.querySelector<HTMLElement>('.ant-pagination-next');
      assert.ok(prevEl && nextEl, `${label} 应包含原生上一页/下一页项`);
      assert.equal(prevEl.textContent.trim(), '', `${label} 不得包含手写文字「上一页」`);
      assert.equal(nextEl.textContent.trim(), '', `${label} 不得包含手写文字「下一页」`);
      assert.ok(prevEl.querySelector('svg[data-icon="left"]'), `${label} 应使用原生左箭头图标`);
      assert.ok(nextEl.querySelector('svg[data-icon="right"]'), `${label} 应使用原生右箭头图标`);

      const page2 = nav.querySelector<HTMLElement>('.ant-pagination-item-2 a');
      assert.ok(page2, `${label} 应包含第 2 页`);
      await click(page2);
      assert.deepEqual(pageChanges, [2], `${label} 点击页码应回调 onChange(2)`);

      // 显式开启 showSizeChanger 时应渲染条数切换器
      await renderWithZhCN(
        React.createElement(Comp, {
          total: 200,
          pageIndex: 1,
          pageSize: 50,
          showSizeChanger: true,
          onChange: () => {},
        }),
      );
      assert.ok(
        mountNode.querySelector('.ant-pagination-options-size-changer'),
        `${label} 显式传入 showSizeChanger={true} 时应展示条数选择器`,
      );

      // hideOnSinglePage 默认生效
      await renderWithZhCN(
        React.createElement(Comp, {
          total: 20,
          pageIndex: 1,
          pageSize: 50,
          onChange: () => {},
        }),
      );
      assert.equal(mountNode.querySelector('.ant-pagination'), null, `${label} 单页时默认隐藏`);
    }

    // 11. 静态守护：WorkPlace.tsx 已移除非法 'bottomCenters' 与手写文字 itemRender
    const workPlaceSource = fs.readFileSync(
      path.resolve(__dirname, '../pages/Admin/organization/systemSetting/component/WorkPlace.tsx'),
      'utf8',
    );
    assert.equal(workPlaceSource.includes('bottomCenters'), false, 'WorkPlace.tsx 不得再包含非法 bottomCenters');
    assert.ok(workPlaceSource.includes("placement: ['bottomCenter']"), 'WorkPlace.tsx 应使用合法 placement: [\'bottomCenter\']');
    assert.equal(workPlaceSource.includes('itemRender'), false, 'WorkPlace.tsx 不得再包含手写 itemRender');

    console.log('desktopModern/paginationNative.spec: 工作表/后台/知识库 Antd 6 原生分页全部断言通过');
  } finally {
    await React.act(async () => {
      root.unmount();
    });
    await browser.happyDOM.close();
    for (const channel of openedChannels) {
      channel.port1.close();
      channel.port2.close();
    }
  }
}

void main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
