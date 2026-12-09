import type { ComponentType, ReactElement, ReactNode } from 'react';
import type { SpecHarness } from '../../../../../scripts/spec-harness';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const fs: typeof import('node:fs') = require('node:fs');
const path: typeof import('node:path') = require('node:path');
const { Window }: typeof import('happy-dom') = require('happy-dom');
const React: typeof import('react') = require('react');
const ReactDOMClient: typeof import('react-dom/client') = require('react-dom/client');
const ReactJsxRuntime: unknown = require('react/jsx-runtime');
const _ = require('lodash') as typeof import('lodash');
const reactUse = require('react-use') as typeof import('react-use');
const harness: SpecHarness = require('../../../../../scripts/spec-harness.ts');

const ROOT = harness.ROOT;

type PropsRecord = Record<string, unknown>;

interface CapturedRender {
  inputNumbers: PropsRecord[];
  selects: PropsRecord[];
  inputs: PropsRecord[];
}

function createStyledStub(): unknown {
  const makeTag = (tag: string | ComponentType<PropsRecord>) => {
    return (_strings: TemplateStringsArray, ..._exprs: unknown[]) => {
      return function StyledStub(props: PropsRecord) {
        const children = props['children'] as ReactNode;
        if (typeof tag === 'string') {
          return React.createElement(tag, { className: props['className'] as string | undefined }, children);
        }
        return React.createElement(tag, props, children);
      };
    };
  };
  const styledFn = (comp: ComponentType<PropsRecord>) => makeTag(comp);
  return new Proxy(styledFn, {
    get(_target, prop) {
      return makeTag(String(prop));
    },
  });
}

function createAntdCapture(): { antd: Record<string, unknown>; captured: CapturedRender; reset: () => void } {
  const captured: CapturedRender = {
    inputNumbers: [],
    selects: [],
    inputs: [],
  };

  const InputNumber = (props: PropsRecord) => {
    captured.inputNumbers.push(props);
    return React.createElement('input', {
      'data-antd': 'InputNumber',
      value: props['value'] == null ? '' : String(props['value']),
      readOnly: true,
    });
  };

  const Select = (props: PropsRecord) => {
    captured.selects.push(props);
    return React.createElement('div', {
      'data-antd': 'Select',
      'data-value': props['value'] == null ? '' : String(props['value']),
    });
  };

  const Input = (props: PropsRecord) => {
    captured.inputs.push(props);
    return React.createElement('input', {
      'data-antd': 'Input',
      value: props['value'] == null ? '' : String(props['value']),
      readOnly: true,
    });
  };

  return {
    antd: { InputNumber, Select, Input },
    captured,
    reset: () => {
      captured.inputNumbers.length = 0;
      captured.selects.length = 0;
      captured.inputs.length = 0;
    },
  };
}

function loadComponent<P extends PropsRecord>(
  relPath: string,
  overrides: Record<string, unknown>,
): ComponentType<P> {
  const absPath = path.join(ROOT, relPath);
  const compiled = harness.transformFileSync(absPath, {
    plugins: ['@babel/plugin-transform-modules-commonjs'],
  });
  assert.ok(compiled?.code, `Failed to transform ${relPath}`);

  const mod: { exports: { default?: ComponentType<P> } } = { exports: {} };
  const localRequire = (request: string): unknown => {
    if (Object.prototype.hasOwnProperty.call(overrides, request)) {
      return overrides[request];
    }
    if (request === 'react') return React;
    if (request === 'react/jsx-runtime') return ReactJsxRuntime;
    if (request === 'lodash') return _;
    if (request === 'react-use') return reactUse;
    if (request === 'styled-components') return { __esModule: true, default: createStyledStub() };
    if (/\.(css|less)$/.test(request)) return {};
    if (request.startsWith('.')) {
      const resolved = harness.resolveFile(harness.stripStale(path.resolve(path.dirname(absPath), request)));
      if (resolved) {
        const subCompiled = harness.transformFileSync(resolved, {
          plugins: ['@babel/plugin-transform-modules-commonjs'],
        });
        assert.ok(subCompiled?.code, `Failed to transform transitive ${resolved}`);
        const subMod: { exports: unknown } = { exports: {} };
        // eslint-disable-next-line no-new-func
        new Function('module', 'exports', 'require', subCompiled.code)(subMod, subMod.exports, localRequire);
        return subMod.exports;
      }
    }
    return require(request);
  };

  // eslint-disable-next-line no-new-func
  new Function('module', 'exports', 'require', compiled.code)(mod, mod.exports, localRequire);
  assert.ok(mod.exports.default, `Missing default export in ${relPath}`);
  return mod.exports.default;
}

async function runTests(): Promise<void> {
  const browser = new Window({ url: 'http://localhost/' });
  const prevWindow = Reflect.get(globalThis, 'window');
  const prevDocument = Reflect.get(globalThis, 'document');
  const prevGlobalL = Reflect.get(globalThis, '_l');
  const prevActEnv = Reflect.get(globalThis, 'IS_REACT_ACT_ENVIRONMENT');

  Reflect.set(globalThis, 'window', browser);
  Reflect.set(globalThis, 'document', browser.document);
  Reflect.set(globalThis, '_l', (s: string) => s);
  Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', true);
  Reflect.set(browser, 'auto_id_reset', {});

  const container = browser.document.createElement('div');
  browser.document.body.appendChild(container);
  const root = ReactDOMClient.createRoot(container as unknown as Element);

  const renderElement = async (el: ReactElement) => {
    await React.act(async () => {
      root.render(el);
    });
  };

  try {
    const { antd, captured, reset } = createAntdCapture();

    const settingStub = {
      getAdvanceSetting: (data: PropsRecord = {}, key?: string) => {
        const adv = (data['advancedSetting'] as Record<string, unknown> | undefined) || {};
        return key ? adv[key] : adv;
      },
      handleAdvancedSettingChange: (data: PropsRecord, patch: Record<string, unknown>) => ({
        ...data,
        advancedSetting: {
          ...((data['advancedSetting'] as Record<string, unknown> | undefined) || {}),
          ...patch,
        },
      }),
    };

    const mingUiStub = {
      Icon: (props: PropsRecord) => React.createElement('i', { 'data-icon': props['icon'] }),
      Checkbox: (props: PropsRecord) => React.createElement('div', { 'data-checkbox': true }, props['children'] as ReactNode),
      Dropdown: (props: PropsRecord) => React.createElement('div', { 'data-dropdown': props['value'] }),
      Button: (props: PropsRecord) => React.createElement('button', { type: 'button' }, props['children'] as ReactNode),
      Dialog: (props: PropsRecord) => React.createElement('div', { 'data-dialog': true }, props['children'] as ReactNode),
      RadioGroup: (props: PropsRecord) => React.createElement('div', { 'data-radiogroup': props['checkedValue'] }),
    };

    const tooltipStub = {
      Tooltip: (props: PropsRecord) => React.createElement('span', null, props['children'] as ReactNode),
    };

    const styledSettingStub = {
      SettingItem: (props: PropsRecord) => React.createElement('div', null, props['children'] as ReactNode),
    };

    // 1. AttachmentConfig: type === 50 unbounded, normal upper bound, step writeback, blur fallback
    {
      const AttachmentConfig = loadComponent<PropsRecord>(
        'src/pages/widgetConfig/widgetSetting/components/AttachmentConfig.tsx',
        {
          antd,
          'src/pages/widgetConfig/util/setting': settingStub,
          '../../util/advancedSettingBoundary': {
            numberSetting: (v: unknown) => (v === undefined || v === null || v === '' ? '' : Number(v)),
          },
        },
      );

      // 1a. API query parameter (type === 50) must have max === undefined
      const updates50: PropsRecord[] = [];
      reset();
      await renderElement(
        React.createElement(AttachmentConfig, {
          data: { type: 50, advancedSetting: { maxcount: 5 } },
          minCount: 1,
          attr: 'maxcount',
          onChange: (val: PropsRecord) => updates50.push(val),
        }),
      );
      assert.equal(captured.inputNumbers.length, 1, 'AttachmentConfig 应渲染 1 个原生 InputNumber');
      const props50 = captured.inputNumbers[0]!;
      assert.equal(props50['min'], 1);
      assert.equal(props50['max'], undefined, 'AttachmentConfig data.type === 50 必须不设上限 (max === undefined)');
      assert.equal(props50['precision'], 0);
      assert.equal(props50['step'], 1);
      assert.equal(props50['controls'], true);
      assert.equal(props50['changeOnWheel'], false);
      assert.equal(props50['value'], 5);

      await React.act(async () => {
        (props50['onChange'] as (v: number | null) => void)(250);
      });
      assert.equal(
        ((updates50[0]?.['advancedSetting'] as Record<string, unknown>) || {})['maxcount'],
        250,
        'AttachmentConfig type === 50 不得截断大于 20 的输入值',
      );

      // 1b. Normal attachment (type === 14): max === 20, step writeback & empty blur fallback to minCount
      const updates14: PropsRecord[] = [];
      reset();
      await renderElement(
        React.createElement(AttachmentConfig, {
          data: { type: 14, advancedSetting: { maxcount: 4 } },
          minCount: 2,
          attr: 'maxcount',
          onChange: (val: PropsRecord) => updates14.push(val),
        }),
      );
      const props14 = captured.inputNumbers[captured.inputNumbers.length - 1]!;
      assert.equal(props14['min'], 2);
      assert.equal(props14['max'], 20);

      await React.act(async () => {
        (props14['onChange'] as (v: number | null) => void)(99);
      });
      assert.equal(
        ((updates14[0]?.['advancedSetting'] as Record<string, unknown>) || {})['maxcount'],
        20,
        'AttachmentConfig 非 50 类型应按 maxNum 上限收敛',
      );

      // Empty value does not immediately call onChange; blur falls back to minCount
      const countBeforeClear = updates14.length;
      const latestProps14 = captured.inputNumbers[captured.inputNumbers.length - 1]!;
      await React.act(async () => {
        (latestProps14['onChange'] as (v: number | null) => void)(null);
      });
      assert.equal(updates14.length, countBeforeClear, '清空输入时暂不立即回调 onChange');

      const propsAfterClear = captured.inputNumbers[captured.inputNumbers.length - 1]!;
      await React.act(async () => {
        (propsAfterClear['onBlur'] as () => void)();
      });
      assert.equal(
        ((updates14[updates14.length - 1]?.['advancedSetting'] as Record<string, unknown>) || {})['maxcount'],
        2,
        '失焦兜底空值必须回退至 minCount',
      );
    }

    // 2. PointerConfig: normal maxDot=14 vs percent maxDot=12, clear to '', integer clamp
    {
      const PointerConfig = loadComponent<PropsRecord>(
        'src/pages/widgetConfig/widgetSetting/components/PointerConfig.tsx',
        {
          antd,
          'ming-ui': mingUiStub,
          'ming-ui/antd-components': tooltipStub,
          '../../styled': styledSettingStub,
          '../../util/setting': settingStub,
        },
      );

      const updates: PropsRecord[] = [];
      reset();
      await renderElement(
        React.createElement(PointerConfig, {
          data: { controlId: 'c1', type: 6, dot: 2, advancedSetting: { numshow: '0' } },
          onChange: (val: PropsRecord) => updates.push(val),
        }),
      );
      assert.equal(captured.inputNumbers.length, 1, 'PointerConfig 应渲染原生 InputNumber');
      const normalProps = captured.inputNumbers[0]!;
      assert.equal(normalProps['min'], 0);
      assert.equal(normalProps['max'], 14);
      assert.equal(normalProps['precision'], 0);
      assert.equal(normalProps['step'], 1);
      assert.equal(normalProps['controls'], true);
      assert.equal(normalProps['changeOnWheel'], false);

      await React.act(async () => {
        (normalProps['onChange'] as (v: number | null) => void)(20);
      });
      assert.deepEqual(updates[0], { dot: 14 });

      await React.act(async () => {
        (normalProps['onChange'] as (v: number | null) => void)(null);
      });
      assert.deepEqual(updates[1], { dot: '' });

      reset();
      await renderElement(
        React.createElement(PointerConfig, {
          data: { controlId: 'c2', type: 6, dot: 3, advancedSetting: { numshow: '1' } },
          onChange: (val: PropsRecord) => updates.push(val),
        }),
      );
      assert.equal(captured.inputNumbers[0]?.['max'], 12, '百分比数值控件小数位上限必须为 12');
    }

    // 3. AutoNumberConfig: length uses InputNumber(2..8); start MUST stay <Input> (2^62 safety)
    {
      const AutoNumberConfig = loadComponent<PropsRecord>(
        'src/pages/widgetConfig/widgetSetting/components/autoId/AutoNumberConfig.tsx',
        {
          antd,
          'ming-ui': mingUiStub,
          'ming-ui/antd-components': tooltipStub,
          '../../../components/Icon': { __esModule: true, default: mingUiStub.Icon },
          '../../../styled': styledSettingStub,
        },
      );

      reset();
      await renderElement(
        React.createElement(AutoNumberConfig, {
          controlId: 'auto1',
          rule: { length: 4, start: '9007199254740993', repeatType: 0, format: '' },
          onClose: () => {},
          onOk: () => {},
        }),
      );
      assert.equal(captured.inputNumbers.length, 1, 'AutoNumberConfig 仅「位数」使用 InputNumber');
      assert.equal(captured.inputs.length, 1, 'AutoNumberConfig「开始值」必须保持 <Input> 以安全承载大整数字符串');
      assert.equal(captured.inputs[0]?.['value'], '9007199254740993');

      const lenProps = captured.inputNumbers[0]!;
      assert.equal(lenProps['min'], 2);
      assert.equal(lenProps['max'], 8);
      assert.equal(lenProps['precision'], 0);
      assert.equal(lenProps['step'], 1);
      assert.equal(lenProps['value'], 4);

      await React.act(async () => {
        (lenProps['onChange'] as (v: number | null) => void)(12);
      });
      assert.equal(captured.inputNumbers[captured.inputNumbers.length - 1]?.['value'], 8, '位数上限收敛至 8');

      const afterMaxProps = captured.inputNumbers[captured.inputNumbers.length - 1]!;
      await React.act(async () => {
        (afterMaxProps['onChange'] as (v: number | null) => void)(1);
      });
      assert.equal(captured.inputNumbers[captured.inputNumbers.length - 1]?.['value'], 2, '位数下限收敛至 2');
    }

    // 4. SelectCount: dual-mode (<Select> when mode === 'select' || needCloseSelect; <InputNumber> otherwise)
    {
      const SelectCount = loadComponent<PropsRecord>(
        'src/pages/customPage/components/editWidget/button/SelectCount.tsx',
        { antd },
      );

      // 4a. Select mode with close option + suffix
      const selectUpdates: Array<number | false> = [];
      reset();
      await renderElement(
        React.createElement(SelectCount, {
          minCount: 1,
          maxCount: 4,
          count: false,
          needCloseSelect: true,
          suffix: '秒',
          mode: 'select',
          onChange: (v: number | false) => selectUpdates.push(v),
        }),
      );
      assert.equal(captured.selects.length, 1, 'mode="select"/needCloseSelect 必须渲染原生 Select');
      assert.equal(captured.inputNumbers.length, 0);
      const selProps = captured.selects[0]!;
      assert.equal(selProps['popupMatchSelectWidth'], false);
      const options = selProps['options'] as Array<{ label: string; value: number | string }>;
      assert.deepEqual(
        options.map(o => o.label),
        ['关闭', '1秒', '2秒', '3秒', '4秒'],
      );
      const closeOptValue = options[0]!.value;
      assert.equal(selProps['value'], closeOptValue);

      (selProps['onChange'] as (v: number | string) => void)(3);
      (selProps['onChange'] as (v: number | string) => void)(closeOptValue);
      assert.deepEqual(selectUpdates, [3, false], 'SelectCount 必须支持回传数字与 false 关闭值');

      // 4b. Default mode: native InputNumber
      const numUpdates: Array<number | false> = [];
      reset();
      await renderElement(
        React.createElement(SelectCount, {
          minCount: 1,
          maxCount: 20,
          count: 6,
          suffix: '张',
          onChange: (v: number | false) => numUpdates.push(v),
        }),
      );
      assert.equal(captured.inputNumbers.length, 1, 'SelectCount 默认态必须渲染原生 InputNumber');
      assert.equal(captured.selects.length, 0);
      const numProps = captured.inputNumbers[0]!;
      assert.equal(numProps['min'], 1);
      assert.equal(numProps['max'], 20);
      assert.equal(numProps['precision'], 0);
      assert.equal(numProps['step'], 1);
      assert.equal(numProps['controls'], true);
      assert.equal(numProps['changeOnWheel'], false);
      assert.equal(numProps['suffix'], '张');
      assert.equal(numProps['value'], 6);

      (numProps['onChange'] as (v: number | null) => void)(99);
      (numProps['onChange'] as (v: number | null) => void)(0);
      assert.deepEqual(numUpdates, [20, 1]);
    }

    // 5. Static cleanliness assertions across Track 29A files
    {
      const selectCountSrc = fs.readFileSync(
        path.join(ROOT, 'src/pages/customPage/components/editWidget/button/SelectCount.tsx'),
        'utf8',
      );
      assert.equal(selectCountSrc.includes('@rc-component/trigger'), false);
      assert.equal(selectCountSrc.includes('rc-trigger/assets/index.css'), false);
      assert.equal(selectCountSrc.includes('SelectCountWrap'), false);
      assert.equal(selectCountSrc.includes('CountList'), false);

      const noLegacyStepperFiles = [
        'src/pages/widgetConfig/widgetSetting/components/AttachmentConfig.tsx',
        'src/pages/widgetConfig/widgetSetting/components/PointerConfig.tsx',
        'src/pages/widgetConfig/widgetSetting/components/autoId/AutoNumberConfig.tsx',
        'src/pages/AppSettings/components/Aggregation/components/CalculationDialog.tsx',
        'src/pages/AppSettings/components/Aggregation/components/AggregationCon.tsx',
        'src/pages/customPage/components/editWidget/button/BtnStyles.tsx',
        'src/pages/customPage/components/ConfigSideWrap/ChartColorConfig.tsx',
        'src/pages/customPage/components/ConfigSideWrap/index.tsx',
        'src/pages/Role/PortalCon/setting/LoginSet/index.tsx',
        'src/pages/Role/PortalCon/setting/LoginSet/style.ts',
        'src/pages/Admin/app/globalVariable/components/VarAddOrEditModal.tsx',
        'src/pages/Statistics/components/ChartStyle/index.tsx',
        'src/pages/Statistics/components/ChartStyle/components/NumberStyle.tsx',
        'src/pages/Statistics/components/ChartStyle/components/TitleStyles.tsx',
        'src/pages/Statistics/components/ChartStyle/components/GaugeChartConfig.tsx',
        'src/pages/Statistics/components/ChartStyle/components/Unit.tsx',
        'src/pages/Statistics/components/ChartStyle/components/Label.tsx',
        'src/pages/Statistics/components/DataSource/components/CalculateControlModal.tsx',
        'src/pages/workflow/WorkflowSettings/Detail/index.less',
      ];
      for (const rel of noLegacyStepperFiles) {
        const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
        assert.equal(src.includes('numberControlBox'), false, `${rel} 不得残留 numberControlBox`);
        assert.equal(src.includes('icon="expand_less"'), false, `${rel} 不得残留手写 expand_less 步进箭头`);
      }

      const chartDialogLess = fs.readFileSync(path.join(ROOT, 'src/pages/Statistics/ChartDialog/index.less'), 'utf8');
      assert.equal(chartDialogLess.includes('.columnCountInput'), false);
      assert.equal(chartDialogLess.includes('.ant-tooltip-container'), false);
      assert.equal(chartDialogLess.includes('.chartSelect {'), false);
      assert.equal(chartDialogLess.includes('.chartInput {'), false);

      const filterLess = fs.readFileSync(path.join(ROOT, 'src/pages/workflow/MyProcess/Filter/index.less'), 'utf8');
      assert.equal(filterLess.includes('.selectWrapper {'), false);
      assert.equal(filterLess.includes('.ant-select-suffix'), false);
      assert.equal(filterLess.includes('.ant-input-suffix'), false);
      assert.equal(filterLess.includes('.icon-expand_less'), false);
    }

    console.log('widgetConfig/numberSteppersNative.spec: AttachmentConfig / PointerConfig / AutoNumberConfig / SelectCount 与 Track 29A 静态清零门禁全部通过');
  } finally {
    await React.act(async () => {
      root.unmount();
    });
    await browser.happyDOM.close();
    Reflect.set(globalThis, 'window', prevWindow);
    Reflect.set(globalThis, 'document', prevDocument);
    Reflect.set(globalThis, '_l', prevGlobalL);
    Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', prevActEnv);
  }
}

void runTests();
