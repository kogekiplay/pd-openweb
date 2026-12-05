const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const fs: typeof import('node:fs') = require('node:fs');
const path: typeof import('node:path') = require('node:path');
const React: typeof import('react') = require('react');
const ReactDOMServer: typeof import('react-dom/server') = require('react-dom/server');
const { transformFileSync } = require('../../../../../../scripts/spec-harness.ts');

const g = global as Record<string, any>;
const prevL = g['_l'];
const prevMd = g['md'];
const prevWindow = g['window'];

const emittedEvents: string[] = [];

function createMockMingoButton(props: { className?: string; children?: any; onClick?: (e: any) => void }) {
  return React.createElement(
    'div',
    {
      className: `mockMingoButton ${props.className || ''}`.trim(),
      onClick: props.onClick,
    },
    props.children,
  );
}

function loadNoRecords(measuredHeight = 320) {
  const moduleLike: { exports: Record<string, any> } = { exports: {} };
  const { code } = transformFileSync(path.join(__dirname, 'NoRecords.tsx'), {
    babelrc: false,
    presets: ['@babel/preset-react'],
    plugins: ['@babel/plugin-transform-modules-commonjs'],
  });

  const stubs: Record<string, unknown> = {
    'react-use': {
      useMeasure: () => [() => {}, { height: measuredHeight }],
    },
    'src/components/Mingo/ChatBot/CreateByMingoButton': {
      __esModule: true,
      default: createMockMingoButton,
    },
    'src/components/Mingo/ChatBot/enum': {
      MINGO_TASK_TYPE: {
        CREATE_WORKSHEET_DATA_ASSIGNMENT: 'CREATE_WORKSHEET_DATA_ASSIGNMENT',
      },
    },
    'src/utils/common': {
      emitter: {
        emit: (eventName: string) => emittedEvents.push(eventName),
      },
    },
  };

  function localRequire(request: string) {
    return stubs[request] || require(request);
  }

  new Function('module', 'exports', 'require', code)(moduleLike, moduleLike.exports, localRequire);
  return moduleLike.exports.default;
}

function findElement(node: any, predicate: (el: any) => boolean): any {
  if (!node || typeof node !== 'object') return null;
  if (Array.isArray(node)) {
    for (const item of node) {
      const found = findElement(item, predicate);
      if (found) return found;
    }
    return null;
  }
  if (React.isValidElement(node)) {
    if (predicate(node)) return node;
    return findElement((node.props as Record<string, any>).children, predicate);
  }
  return null;
}

try {
  g['_l'] = (text: string) => text;
  g['md'] = { global: { SysSettings: { hideAIBasicFun: false } } };
  g['window'] = {};

  const NoRecords = loadNoRecords(320);

  // 1. 允许新增且未筛选时：展示内联双调 SVG、展示「新建记录」主按钮，且点击按钮仅触发一次 showNewRecord
  {
    let createCalls = 0;
    const tree = NoRecords({
      sheetIsFiltered: false,
      allowAdd: true,
      showNewRecord: () => {
        createCalls += 1;
      },
    });
    const markup = ReactDOMServer.renderToStaticMarkup(tree);
    assert.ok(markup.includes('<svg'), '应渲染内联双调矢量 SVG 空状态插画');
    assert.ok(!markup.includes('record.png'), '不应再渲染旧位图 record.png');
    assert.ok(markup.includes('noRecordsCreateBtn'), '允许新增时应渲染新建记录主按钮');
    assert.ok(markup.includes('新建记录'), '主按钮应包含新建记录文案');

    const outer = findElement(tree, el => el.type === 'div' && String(el.props.className || '').includes('noRecordsInner'));
    const createBtn = findElement(
      tree,
      el => el.type === 'button' && String(el.props.className || '').includes('noRecordsCreateBtn'),
    );
    assert.ok(outer, '应存在外层内容容器');
    assert.ok(createBtn, '应存在新建记录 button 节点');
    assert.equal(createBtn.props.type, 'button', '新建按钮应显式声明 type="button"');

    let stopped = false;
    createBtn.props.onClick({
      stopPropagation: () => {
        stopped = true;
      },
    });
    if (!stopped) {
      outer.props.onClick();
    }
    assert.equal(stopped, true, '点击新建按钮必须调用 stopPropagation 避免与外层点击双触发');
    assert.equal(createCalls, 1, '点击新建按钮应只触发一次 showNewRecord');
  }

  // 2. 筛选无结果时：不渲染新建按钮，外层点击不触发 showNewRecord
  {
    let createCalls = 0;
    const tree = NoRecords({
      sheetIsFiltered: true,
      allowAdd: true,
      showNewRecord: () => {
        createCalls += 1;
      },
    });
    const markup = ReactDOMServer.renderToStaticMarkup(tree);
    assert.ok(!markup.includes('noRecordsCreateBtn'), '筛选无结果时不应渲染新建记录按钮');
    assert.ok(markup.includes('没有符合条件的记录'), '筛选无结果时应展示筛选空态提示');

    const outer = findElement(tree, el => el.type === 'div' && String(el.props.className || '').includes('noRecordsInner'));
    outer.props.onClick();
    assert.equal(createCalls, 0, '筛选无结果时点击外层不应触发 showNewRecord');
  }

  // 3. 无新增权限时：不渲染新建按钮，外层点击不触发 showNewRecord
  {
    let createCalls = 0;
    const tree = NoRecords({
      sheetIsFiltered: false,
      allowAdd: false,
      showNewRecord: () => {
        createCalls += 1;
      },
    });
    const markup = ReactDOMServer.renderToStaticMarkup(tree);
    assert.ok(!markup.includes('noRecordsCreateBtn'), '无新增权限时不应渲染新建记录按钮');
    const outer = findElement(tree, el => el.type === 'div' && String(el.props.className || '').includes('noRecordsInner'));
    outer.props.onClick();
    assert.equal(createCalls, 0, '无新增权限时点击外层不应触发 showNewRecord');
  }

  // 4. allowAdd 为 true 但未传 showNewRecord 函数时：不渲染按钮且点击不抛错
  {
    const tree = NoRecords({
      sheetIsFiltered: false,
      allowAdd: true,
    });
    const markup = ReactDOMServer.renderToStaticMarkup(tree);
    assert.ok(!markup.includes('noRecordsCreateBtn'), '未提供 showNewRecord 回调时不应渲染新建按钮');
    const outer = findElement(tree, el => el.type === 'div' && String(el.props.className || '').includes('noRecordsInner'));
    assert.doesNotThrow(() => outer.props.onClick());
  }

  // 5. 同时开启 AI 生成示例数据时：主按钮与 AI 按钮并排渲染在 noRecordsActions 中，且点击 AI 按钮不会误触发新建记录
  {
    let createCalls = 0;
    emittedEvents.length = 0;
    const tree = NoRecords({
      sheetIsFiltered: false,
      allowAdd: true,
      showGenDataFromMingo: true,
      showNewRecord: () => {
        createCalls += 1;
      },
    });
    const markup = ReactDOMServer.renderToStaticMarkup(tree);
    assert.ok(markup.includes('noRecordsActions'), '应使用统一操作栏容器并排渲染按钮');
    assert.ok(markup.includes('noRecordsCreateBtn'), '应渲染新建记录主按钮');
    assert.ok(markup.includes('AI 生成示例数据'), '应渲染 AI 生成示例数据按钮');

    const mingoBtn = findElement(tree, el => el.type === createMockMingoButton);
    assert.ok(mingoBtn, '应渲染 CreateByMingoButton');
    let stopped = false;
    mingoBtn.props.onClick({
      stopPropagation: () => {
        stopped = true;
      },
    });
    assert.equal(stopped, true, '点击 AI 生成示例数据按钮应阻止冒泡');
    assert.equal(createCalls, 0, '点击 AI 按钮不应触发 showNewRecord');
    assert.deepEqual(emittedEvents, ['SET_MINGO_VISIBLE']);
  }

  // 6. 仍尊重调用方传入的自定义 icon prop
  {
    const tree = NoRecords({
      sheetIsFiltered: false,
      allowAdd: false,
      icon: React.createElement('span', { className: 'customEmptyIcon' }, 'custom'),
    });
    const markup = ReactDOMServer.renderToStaticMarkup(tree);
    assert.ok(markup.includes('customEmptyIcon'), '传入自定义 icon 时应优先渲染自定义图标');
    assert.ok(!markup.includes('noRecordsIllustration'), '传入自定义 icon 时不应再渲染默认插画');
  }

  // 7. 跨端与 Chrome 103 护栏：禁止导入 desktopModern 与使用裸现代 CSS 函数
  {
    const source = fs.readFileSync(path.join(__dirname, 'NoRecords.tsx'), 'utf8');
    assert.equal(/desktopModern/.test(source), false, 'NoRecords.tsx 严禁导入 desktopModern');
    assert.equal(/\b(?:color-mix|oklch)\s*\(|:has\s*\(|@property\b/.test(source), false, 'NoRecords.tsx 严禁使用 Chrome 103 不兼容语法');
  }

  console.log('NoRecords tests passed');
} finally {
  if (prevL === undefined) delete g['_l'];
  else g['_l'] = prevL;
  if (prevMd === undefined) delete g['md'];
  else g['md'] = prevMd;
  if (prevWindow === undefined) delete g['window'];
  else g['window'] = prevWindow;
}
