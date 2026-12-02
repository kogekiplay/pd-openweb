const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const fs: typeof import('node:fs') = require('node:fs');
const path: typeof import('node:path') = require('node:path');
const React: typeof import('react') = require('react');
const { renderToStaticMarkup }: typeof import('react-dom/server') = require('react-dom/server');
const { transformSync } = require('../../../../../scripts/spec-harness.ts') as {
  transformSync: (source: string, options: { filename: string }) => { code: string };
};

const avatorPath = path.resolve(__dirname, 'AvatorInfo.tsx');
const cropperPath = path.resolve(__dirname, 'AvatarCropper.tsx');
const avatorSource = fs.readFileSync(avatorPath, 'utf8');
const cropperSource = fs.readFileSync(cropperPath, 'utf8');

// 1. 源码契约：AvatorInfo 与 AvatarCropper 彻底脱离 react-avatar-edit / konva / findDOMNode
assert.doesNotMatch(avatorSource, /['"]react-avatar-edit['"]/, 'AvatorInfo.tsx 不得残留 react-avatar-edit 引用');
assert.doesNotMatch(cropperSource, /\b(?:konva|findDOMNode|UNSAFE_componentWill)\b/, 'AvatarCropper 不得引用老旧 API');

interface CropState {
  cx: number;
  cy: number;
  radius: number;
}

const styledProxy = new Proxy(
  (Comp: React.ElementType) => () => Comp,
  {
    get(_target, prop: string) {
      return () => (props: Record<string, unknown>) => React.createElement(prop, props);
    },
  },
);

const IconStub = ({ icon, className }: { icon?: string; className?: string }) =>
  React.createElement('i', { className: `icon icon-${icon ?? ''} ${className ?? ''}` });

const cropperMod = { exports: {} as Record<string, unknown> };
new Function('module', 'exports', 'require', transformSync(cropperSource, { filename: cropperPath }).code)(
  cropperMod,
  cropperMod.exports,
  (specifier: string): unknown => {
    switch (specifier) {
      case 'react':
        return React;
      case 'react/jsx-runtime':
        return require('react/jsx-runtime');
      case 'styled-components':
        return { __esModule: true, default: styledProxy };
      case 'ming-ui':
        return { Icon: IconStub };
      default:
        throw new Error(`Unexpected import: ${specifier}`);
    }
  },
);

const AvatarCropper = cropperMod.exports['default'] as React.ComponentType<Record<string, unknown>>;
const clampCropState = cropperMod.exports['clampCropState'] as (
  next: CropState,
  w: number,
  h: number,
  minR: number,
) => CropState;
const computeCropExportRect = cropperMod.exports['computeCropExportRect'] as (
  crop: CropState,
  w: number,
  h: number,
  natW: number,
  natH: number,
) => { sx: number; sy: number; sw: number; sh: number };
const getHandlePosition = cropperMod.exports['getHandlePosition'] as (crop: CropState) => { x: number; y: number };

// 2. 裁剪几何边界约束：半径与中心点始终落在画布内，绝不越界
{
  const clampedOversize = clampCropState({ cx: 250, cy: 250, radius: 400 }, 500, 500, 100);
  assert.deepEqual(clampedOversize, { cx: 250, cy: 250, radius: 250 });

  const clampedTooSmall = clampCropState({ cx: 10, cy: 495, radius: 20 }, 500, 500, 100);
  assert.deepEqual(clampedTooSmall, { cx: 100, cy: 400, radius: 100 });

  const clampedEdge = clampCropState({ cx: -50, cy: 600, radius: 80 }, 200, 200, 30);
  assert.deepEqual(clampedEdge, { cx: 80, cy: 120, radius: 80 });

  // 最小半径超过画布半宽时安全退化为画布最大内切圆半径
  const clampedMobile = clampCropState({ cx: 50, cy: 50, radius: 150 }, 200, 200, 200);
  assert.deepEqual(clampedMobile, { cx: 100, cy: 100, radius: 100 });
}

// 3. 导出矩形坐标换算与缩放手柄定位
{
  const rect = computeCropExportRect({ cx: 250, cy: 250, radius: 150 }, 500, 500, 1000, 1000);
  assert.deepEqual(rect, { sx: 200, sy: 200, sw: 600, sh: 600 });

  const handle = getHandlePosition({ cx: 200, cy: 200, radius: 100 });
  assert.ok(handle.x > 270 && handle.x < 271.5);
  assert.ok(handle.y > 128.5 && handle.y < 130);
}

// 4. React 19 渲染测试：空态输出文件选择器，有图态输出 Canvas 与缩放/清除按钮
{
  const emptyHtml = renderToStaticMarkup(
    React.createElement(AvatarCropper, {
      src: '',
      width: 500,
      height: 500,
      label: '点击这里上传图片',
      onCrop: () => {},
      onClose: () => {},
      onBeforeFileLoad: () => {},
    }),
  );
  assert.match(emptyHtml, /type="file"/);
  assert.match(emptyHtml, /accept="image\/jpeg,image\/png"/);
  assert.match(emptyHtml, /点击这里上传图片/);
  assert.equal(emptyHtml.includes('<canvas'), false);

  const stageHtml = renderToStaticMarkup(
    React.createElement(AvatarCropper, {
      src: 'data:image/png;base64,iVBORw0KGgo=',
      width: 500,
      height: 500,
      cropRadius: 200,
      minCropRadius: 200,
      exportSize: 400,
      exportAsSquare: true,
      onCrop: () => {},
      onClose: () => {},
      onBeforeFileLoad: () => {},
    }),
  );
  assert.match(stageHtml, /<canvas\b[^>]*width="500"[^>]*height="500"/);
  assert.match(stageHtml, /aria-label="清除图片"/);
  assert.match(stageHtml, /aria-label="缩小裁剪区域"/);
  assert.match(stageHtml, /aria-label="放大裁剪区域"/);
}

console.log('Personal/AvatorInfo.spec: 原生 Canvas 裁剪几何/渲染与零 react-avatar-edit 契约全部通过');
