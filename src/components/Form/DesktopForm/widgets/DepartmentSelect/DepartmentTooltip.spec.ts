const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const React: typeof import('react') = require('react');
const { transformFileSync }: import('../../../../../../scripts/spec-harness').SpecHarness = require('../../../../../../scripts/spec-harness.ts');

interface TooltipCapturedProps {
  ref?: unknown;
  title?: unknown;
  onClick?: () => void;
  onContextMenu?: () => void;
  onOpenChange?: (open: boolean) => void;
  children?: unknown;
}

let lastTooltipProps: TooltipCapturedProps | null = null;
const FakeTooltip = React.forwardRef(function FakeTooltip(props: TooltipCapturedProps, ref) {
  lastTooltipProps = { ...props, ref };
  return React.createElement('div', { 'data-tooltip': String(props.title ?? '') }, props.children as React.ReactNode);
});

function loadDepartmentTooltip() {
  const compiled = transformFileSync(path.join(__dirname, 'DepartmentTooltip.tsx'), {
    babelrc: false,
    presets: ['@babel/preset-react'],
    plugins: ['@babel/plugin-transform-modules-commonjs'],
  });
  assert.ok(compiled?.code);
  const mod: { exports: { default?: React.ForwardRefExoticComponent<Record<string, unknown>> } } = { exports: {} };

  const localRequire = (req: string): unknown => {
    if (req === 'react' || req === 'react/jsx-runtime' || req === 'lodash') return require(req);
    if (req === 'ming-ui/antd-components') return { Tooltip: FakeTooltip };
    if (req === 'src/api/department') {
      return { __esModule: true, default: { getDepartmentFullNameByIds: () => Promise.resolve([]) } };
    }
    return {};
  };

  new Function('module', 'exports', 'require', compiled.code)(mod, mod.exports, localRequire);
  assert.ok(mod.exports.default);
  return mod.exports.default;
}

const DepartmentTooltip = loadDepartmentTooltip();
assert.equal(DepartmentTooltip.$$typeof, Symbol.for('react.forward_ref'), 'DepartmentTooltip must use forwardRef');

const ReactDOMServer: typeof import('react-dom/server') = require('react-dom/server');
const onClick = () => {};
const onContextMenu = () => {};
const triggerRef = React.createRef<HTMLDivElement>();

ReactDOMServer.renderToStaticMarkup(
  React.createElement(
    DepartmentTooltip,
    {
      ref: triggerRef,
      item: {
        departmentId: 'd1',
        departmentName: 'Backend',
        departmentPath: [{ depth: 1, departmentName: 'Engineering' }],
      },
      onClick,
      onContextMenu,
    },
    React.createElement('span', null, 'Backend'),
  ),
);

assert.ok(lastTooltipProps);
const captured = lastTooltipProps as TooltipCapturedProps;
assert.equal(captured.onClick, onClick, 'onClick trigger prop must be forwarded to Tooltip');
assert.equal(captured.onContextMenu, onContextMenu, 'onContextMenu trigger prop must be forwarded to Tooltip');
assert.equal(captured.title, 'Engineering/Backend');

lastTooltipProps = null;
const disabledHtml = ReactDOMServer.renderToStaticMarkup(
  React.createElement(
    DepartmentTooltip,
    { disabled: true, item: { departmentName: 'Backend' } },
    React.createElement('span', null, 'Plain'),
  ),
);
assert.equal(lastTooltipProps, null, 'disabled tooltip should render children directly');
assert.equal(disabledHtml, '<span>Plain</span>');

console.log('DepartmentTooltip forwardRef tests passed');
