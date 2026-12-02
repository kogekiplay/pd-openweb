import { useCallback, useEffect, useId, useRef, useState } from 'react';
import type { ChangeEvent, PointerEvent, WheelEvent } from 'react';
import styled from 'styled-components';
import { Icon } from 'ming-ui';

export interface CropState {
  cx: number;
  cy: number;
  radius: number;
}

export interface AvatarCropperProps {
  src: string;
  width: number;
  height: number;
  cropRadius?: number | undefined;
  minCropRadius?: number | undefined;
  exportSize?: number | undefined;
  exportAsSquare?: boolean | undefined;
  mimeTypes?: string | undefined;
  label?: string | undefined;
  onCrop: (previewDataUrl: string) => void;
  onClose: () => void;
  onBeforeFileLoad: (event: ChangeEvent<HTMLInputElement>) => void;
}

const DEFAULT_MIN_RADIUS = 30;
const HANDLE_ANGLE_COS = Math.SQRT1_2;
const HANDLE_ANGLE_SIN = -Math.SQRT1_2;
const HANDLE_HIT_RADIUS = 16;

export function clampCropState(
  next: CropState,
  stageWidth: number,
  stageHeight: number,
  minRadius: number,
): CropState {
  const maxRadius = Math.max(1, Math.floor(Math.min(stageWidth, stageHeight) / 2));
  const safeMin = Math.min(Math.max(1, minRadius), maxRadius);
  const radius = Math.min(maxRadius, Math.max(safeMin, next.radius));
  const cx = Math.min(stageWidth - radius, Math.max(radius, next.cx));
  const cy = Math.min(stageHeight - radius, Math.max(radius, next.cy));
  return { cx, cy, radius };
}

export function computeCropExportRect(
  crop: CropState,
  stageWidth: number,
  stageHeight: number,
  naturalWidth: number,
  naturalHeight: number,
): { sx: number; sy: number; sw: number; sh: number } {
  const xScale = naturalWidth / stageWidth;
  const yScale = naturalHeight / stageHeight;
  const sx = Math.max(0, (crop.cx - crop.radius) * xScale);
  const sy = Math.max(0, (crop.cy - crop.radius) * yScale);
  const sw = Math.min(naturalWidth - sx, crop.radius * 2 * xScale);
  const sh = Math.min(naturalHeight - sy, crop.radius * 2 * yScale);
  return { sx, sy, sw, sh };
}

export function getHandlePosition(crop: CropState): { x: number; y: number } {
  return {
    x: crop.cx + crop.radius * HANDLE_ANGLE_COS,
    y: crop.cy + crop.radius * HANDLE_ANGLE_SIN,
  };
}

function readThemeVar(name: string, fallback: string): string {
  if (typeof window === 'undefined' || typeof document === 'undefined') return fallback;
  const value = window.getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
}

const UploadBox = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  border: 1.5px dashed var(--color-border-tertiary);
  border-radius: var(--radius-md);
  background-color: var(--color-background-secondary);
  color: var(--color-text-primary);
  text-align: center;
  transition:
    border-color 0.16s ease,
    background-color 0.16s ease;

  &:hover {
    border-color: var(--color-primary);
    background-color: var(--color-background-hover);
  }
`;

const HiddenFileInput = styled.input`
  position: absolute;
  width: 1px;
  height: 1px;
  opacity: 0;
  overflow: hidden;
  pointer-events: none;
`;

const UploadLabel = styled.label`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  width: 100%;
  height: 100%;
  cursor: pointer;
  font-size: var(--font-lg);
  font-weight: 600;
  color: var(--color-text-primary);
  user-select: none;
`;

const StageWrap = styled.div`
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-md);
  overflow: hidden;
  background-color: var(--color-background-secondary);
  border: 1px solid var(--color-border-secondary);
  user-select: none;
`;

const StageCanvas = styled.canvas`
  display: block;
  touch-action: none;
`;

const StageActionBtn = styled.button`
  position: absolute;
  z-index: 2;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: 1px solid var(--color-border-secondary);
  border-radius: var(--radius-circle);
  background-color: var(--color-background-card);
  color: var(--color-text-primary);
  box-shadow: var(--shadow-sm);
  cursor: pointer;
  transition:
    background-color 0.14s ease,
    color 0.14s ease;

  &:hover {
    background-color: var(--color-background-hover);
    color: var(--color-primary);
  }

  &:focus-visible {
    outline: none;
    box-shadow: 0 0 0 2px var(--color-primary-focus-outer);
  }
`;

const CloseBtn = styled(StageActionBtn)`
  top: 10px;
  left: 10px;
`;

const ZoomBar = styled.div`
  position: absolute;
  right: 10px;
  bottom: 10px;
  z-index: 2;
  display: inline-flex;
  gap: var(--space-1);
`;

const ZoomBtn = styled(StageActionBtn)`
  position: static;
`;

type DragMode = 'none' | 'move' | 'resize';

export default function AvatarCropper({
  src,
  width,
  height,
  cropRadius,
  minCropRadius,
  exportSize,
  exportAsSquare = true,
  mimeTypes = 'image/jpeg,image/png',
  label = '上传图片',
  onCrop,
  onClose,
  onBeforeFileLoad,
}: AvatarCropperProps) {
  const inputId = useId();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const dragRef = useRef<{
    mode: DragMode;
    pointerId: number;
    startX: number;
    startY: number;
    startCrop: CropState;
  }>({
    mode: 'none',
    pointerId: -1,
    startX: 0,
    startY: 0,
    startCrop: { cx: width / 2, cy: height / 2, radius: DEFAULT_MIN_RADIUS },
  });
  const onCropRef = useRef(onCrop);
  onCropRef.current = onCrop;

  const effectiveMinRadius = minCropRadius ?? DEFAULT_MIN_RADIUS;
  const initialRadius = cropRadius ?? Math.floor(Math.min(width, height) / 3);
  const [crop, setCrop] = useState<CropState>(() =>
    clampCropState({ cx: width / 2, cy: height / 2, radius: initialRadius }, width, height, effectiveMinRadius),
  );
  const cropRef = useRef(crop);
  cropRef.current = crop;
  const [cursor, setCursor] = useState<'default' | 'move' | 'nesw-resize'>('default');

  const exportPreview = useCallback(
    (currentCrop: CropState) => {
      const image = imageRef.current;
      if (!image) return;
      const naturalWidth = image.naturalWidth || image.width;
      const naturalHeight = image.naturalHeight || image.height;
      if (!naturalWidth || !naturalHeight) return;

      const { sx, sy, sw, sh } = computeCropExportRect(currentCrop, width, height, naturalWidth, naturalHeight);
      const outSize = Math.max(1, Math.round(exportSize || currentCrop.radius * 2));
      const outCanvas = document.createElement('canvas');
      outCanvas.width = outSize;
      outCanvas.height = outSize;
      const outCtx = outCanvas.getContext('2d');
      if (!outCtx) return;

      if (!exportAsSquare) {
        outCtx.beginPath();
        outCtx.arc(outSize / 2, outSize / 2, outSize / 2, 0, Math.PI * 2);
        outCtx.closePath();
        outCtx.clip();
      }
      outCtx.drawImage(image, sx, sy, sw, sh, 0, 0, outSize, outSize);
      onCropRef.current(outCanvas.toDataURL('image/png'));
    },
    [exportAsSquare, exportSize, height, width],
  );

  const drawStage = useCallback(
    (currentCrop: CropState) => {
      const canvas = canvasRef.current;
      const image = imageRef.current;
      if (!canvas || !image) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const overlayColor = readThemeVar('--color-background-overlay', 'CanvasText');
      const strokeColor = readThemeVar('--color-white', 'Canvas');
      const accentColor = readThemeVar('--color-primary', 'Highlight');

      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(image, 0, 0, width, height);

      // 使用 evenodd 挖空圆形裁剪窗口外的半透明遮罩
      ctx.save();
      ctx.fillStyle = overlayColor;
      ctx.beginPath();
      ctx.rect(0, 0, width, height);
      ctx.arc(currentCrop.cx, currentCrop.cy, currentCrop.radius, 0, Math.PI * 2, true);
      ctx.fill('evenodd');
      ctx.restore();

      // 裁剪圈虚线描边
      ctx.save();
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.arc(currentCrop.cx, currentCrop.cy, currentCrop.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // 右上缩放手柄
      const handle = getHandlePosition(currentCrop);
      ctx.save();
      ctx.fillStyle = strokeColor;
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(handle.x, handle.y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    },
    [height, width],
  );

  useEffect(() => {
    if (!src) {
      imageRef.current = null;
      return undefined;
    }

    let cancelled = false;
    const image = new Image();
    image.crossOrigin = 'anonymous';

    image.onload = () => {
      if (cancelled) return;
      imageRef.current = image;
      const resetCrop = clampCropState(
        { cx: width / 2, cy: height / 2, radius: initialRadius },
        width,
        height,
        effectiveMinRadius,
      );
      cropRef.current = resetCrop;
      setCrop(resetCrop);
      drawStage(resetCrop);
      exportPreview(resetCrop);
    };

    image.src = src;

    return () => {
      cancelled = true;
      image.onload = null;
      imageRef.current = null;
    };
  }, [drawStage, effectiveMinRadius, exportPreview, height, initialRadius, src, width]);

  useEffect(() => {
    if (src && imageRef.current) {
      drawStage(crop);
    }
  }, [crop, drawStage, src]);

  const getLocalPoint = (event: PointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const scaleX = rect.width ? width / rect.width : 1;
    const scaleY = rect.height ? height / rect.height : 1;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  };

  const hitTest = (x: number, y: number, currentCrop: CropState): DragMode => {
    const handle = getHandlePosition(currentCrop);
    if (Math.hypot(x - handle.x, y - handle.y) <= HANDLE_HIT_RADIUS) {
      return 'resize';
    }
    if (Math.hypot(x - currentCrop.cx, y - currentCrop.cy) <= currentCrop.radius) {
      return 'move';
    }
    return 'none';
  };

  const handlePointerDown = (event: PointerEvent<HTMLCanvasElement>) => {
    const { x, y } = getLocalPoint(event);
    const mode = hitTest(x, y, cropRef.current);
    if (mode === 'none') return;
    event.preventDefault();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    dragRef.current = {
      mode,
      pointerId: event.pointerId,
      startX: x,
      startY: y,
      startCrop: cropRef.current,
    };
  };

  const handlePointerMove = (event: PointerEvent<HTMLCanvasElement>) => {
    const { x, y } = getLocalPoint(event);
    const drag = dragRef.current;

    if (drag.mode === 'none') {
      const hoverMode = hitTest(x, y, cropRef.current);
      setCursor(hoverMode === 'resize' ? 'nesw-resize' : hoverMode === 'move' ? 'move' : 'default');
      return;
    }

    if (drag.pointerId !== event.pointerId) return;
    event.preventDefault();

    if (drag.mode === 'move') {
      const next = clampCropState(
        {
          cx: drag.startCrop.cx + (x - drag.startX),
          cy: drag.startCrop.cy + (y - drag.startY),
          radius: drag.startCrop.radius,
        },
        width,
        height,
        effectiveMinRadius,
      );
      cropRef.current = next;
      setCrop(next);
    } else if (drag.mode === 'resize') {
      const dist = Math.hypot(x - drag.startCrop.cx, y - drag.startCrop.cy);
      const next = clampCropState(
        {
          cx: drag.startCrop.cx,
          cy: drag.startCrop.cy,
          radius: dist,
        },
        width,
        height,
        effectiveMinRadius,
      );
      cropRef.current = next;
      setCrop(next);
    }
  };

  const finishDrag = (event: PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    if (drag.mode === 'none' || drag.pointerId !== event.pointerId) return;
    event.currentTarget.releasePointerCapture?.(event.pointerId);
    dragRef.current.mode = 'none';
    dragRef.current.pointerId = -1;
    exportPreview(cropRef.current);
  };

  const adjustRadius = (delta: number) => {
    const next = clampCropState(
      {
        cx: cropRef.current.cx,
        cy: cropRef.current.cy,
        radius: cropRef.current.radius + delta,
      },
      width,
      height,
      effectiveMinRadius,
    );
    cropRef.current = next;
    setCrop(next);
    exportPreview(next);
  };

  const handleWheel = (event: WheelEvent<HTMLCanvasElement>) => {
    event.preventDefault();
    const step = event.deltaY < 0 ? 12 : -12;
    adjustRadius(step);
  };

  if (!src) {
    return (
      <UploadBox style={{ width, height }}>
        <HiddenFileInput id={inputId} type="file" accept={mimeTypes} onChange={onBeforeFileLoad} />
        <UploadLabel htmlFor={inputId}>
          <Icon icon="upload" className="Font24 textTertiary" />
          <span>{label}</span>
        </UploadLabel>
      </UploadBox>
    );
  }

  return (
    <StageWrap style={{ width, height }}>
      <CloseBtn type="button" onClick={onClose} aria-label="清除图片">
        <Icon icon="close" className="Font14" />
      </CloseBtn>
      <StageCanvas
        ref={canvasRef}
        width={width}
        height={height}
        style={{ width, height, cursor }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onWheel={handleWheel}
      />
      <ZoomBar>
        <ZoomBtn type="button" onClick={() => adjustRadius(-16)} aria-label="缩小裁剪区域">
          <Icon icon="minus" className="Font14" />
        </ZoomBtn>
        <ZoomBtn type="button" onClick={() => adjustRadius(16)} aria-label="放大裁剪区域">
          <Icon icon="add" className="Font14" />
        </ZoomBtn>
      </ZoomBar>
    </StageWrap>
  );
}
