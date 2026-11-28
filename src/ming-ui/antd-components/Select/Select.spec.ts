const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const React = require('react');
const { transformFileSync } = require('../../../../scripts/spec-harness.ts');

const mod: { exports: Record<string, unknown> } = { exports: {} };
const transformed = transformFileSync(path.join(__dirname, 'Select.tsx'), {
  plugins: ['@babel/plugin-transform-modules-commonjs'],
});
assert.ok(transformed && typeof transformed.code === 'string');

const localRequire = (req: string): unknown => {
  if (req === 'antd') {
    return {
      Divider: () => null,
      Input: () => null,
      Select: Object.assign(() => null, {
        Option: () => null,
        OptGroup: () => null,
        SECRET_COMBOBOX_MODE_DO_NOT_USE: 'SECRET',
      }),
    };
  }
  if (req === 'ming-ui') return { Icon: () => null };
  if (req.endsWith('.less')) return {};
  return require(req);
};

// eslint-disable-next-line no-new-func
new Function('module', 'exports', 'require', transformed.code)(mod, mod.exports, localRequire);

const getSelectProps = mod.exports['getSelectProps'] as (props: Record<string, unknown>) => Record<string, unknown>;
const COPYABLE_SINGLE_LABEL_CLASS_NAME = mod.exports['COPYABLE_SINGLE_LABEL_CLASS_NAME'] as string;
const COPYABLE_ITEM_CONTENT_CLASS_NAME = mod.exports['COPYABLE_ITEM_CONTENT_CLASS_NAME'] as string;
const COPYABLE_ITEM_ACTION_CLASS_NAME = mod.exports['COPYABLE_ITEM_ACTION_CLASS_NAME'] as string;

// Uses ant- prefix (never hap-)
assert.ok(COPYABLE_SINGLE_LABEL_CLASS_NAME.startsWith('ant-select-'));
assert.ok(COPYABLE_ITEM_CONTENT_CLASS_NAME.startsWith('ant-select-'));
assert.ok(COPYABLE_ITEM_ACTION_CLASS_NAME.startsWith('ant-select-'));

// 1. Default copyable=false does not wrap labelRender or tagRender
const plain = getSelectProps({ value: 'a' });
assert.equal(plain['labelRender'], undefined);
assert.equal(plain['tagRender'], undefined);

// 2. Single mode copyable=true wraps labelRender and sets ant-select copyable classNames
const single = getSelectProps({ copyable: true });
assert.equal(typeof single['labelRender'], 'function');
const singleClassNames = single['classNames'] as Record<string, string>;
assert.ok(singleClassNames['content']?.includes('ant-select-copyable-single-content'));
assert.ok(singleClassNames['input']?.includes('ant-select-copyable-single-input'));

const renderedLabel = (single['labelRender'] as (info: { label: string; value: string }) => React.ReactElement<{
  className: string;
  title: string;
}>)({ label: '选项一', value: '1' });
assert.equal(renderedLabel.props.className, COPYABLE_SINGLE_LABEL_CLASS_NAME);
assert.equal(renderedLabel.props.title, '选项一');

// 3. Multiple mode copyable=true wraps custom tagRender and marks close button with action class
const onClose = () => {};
const multiple = getSelectProps({
  mode: 'multiple',
  copyable: true,
  tagRender: (info: { label: string; onClose: () => void }) =>
    React.createElement(
      'span',
      { className: 'customTag' },
      React.createElement('span', null, info.label),
      React.createElement('button', { className: 'closeBtn', onClick: info.onClose }, 'x'),
    ),
});
assert.equal(typeof multiple['tagRender'], 'function');
const tag = (multiple['tagRender'] as (info: { label: string; onClose: () => void }) => React.ReactElement<{
  className: string;
  style: Record<string, string>;
  children: React.ReactElement<{ className: string }>[];
}>)({ label: '标签A', onClose });
assert.ok(tag.props.className.includes('customTag'));
assert.ok(tag.props.className.includes(COPYABLE_ITEM_CONTENT_CLASS_NAME));
assert.equal(tag.props.style['userSelect'], 'text');
const closeButton = tag.props.children[1];
assert.ok(closeButton?.props.className.includes(COPYABLE_ITEM_ACTION_CLASS_NAME));

console.log('Select copyable spec passed');
