export const DEFAULT_WATERMARK_FONT_WEIGHT = 300;

export function getNumberValue(value: unknown, defaultValue: number): number {
  const numberValue = Number(value);
  return Number.isNaN(numberValue) ? defaultValue : numberValue;
}

export function getTextWidthRatio(char: string): number {
  if (/[\u2e80-\u9fff\uf900-\ufaff]/.test(char)) {
    return 1;
  }

  if (/\s/.test(char)) {
    return 0.3;
  }

  return 0.6;
}

export function getEstimatedTextWidth(text: string | number | null | undefined, fontSize: number): number {
  return Array.from(String(text ?? '')).reduce((sum, char) => sum + getTextWidthRatio(char) * fontSize, 0);
}

export function getEstimatedContentWidth(
  content: string | string[] | null | undefined,
  fontSize: number,
): number {
  const contents = Array.isArray(content) ? content : content != null ? [content] : [];

  if (!contents.length) {
    return 0;
  }

  const width = Math.max(...contents.map(item => getEstimatedTextWidth(item, fontSize)));

  return Math.ceil(width || 0);
}

export interface LegacyOffsetParams {
  gapX: number;
  gapY: number;
  offsetLeft?: number | undefined;
  offsetTop?: number | undefined;
  fontSize: number;
  width: number;
  contentWidth: number;
  image?: string | undefined;
}

export function getLegacyOffset({
  gapX,
  gapY,
  offsetLeft,
  offsetTop,
  fontSize,
  width,
  contentWidth,
  image,
}: LegacyOffsetParams): [number, number] {
  const legacyOffsetLeft = offsetLeft ?? gapX / 2;
  const legacyOffsetTop = offsetTop ?? gapY / 2;
  const legacyFontSize = getNumberValue(fontSize, 16);

  return [
    legacyOffsetLeft + contentWidth / 2 + gapX / 2 - width / 2,
    legacyOffsetTop - (image ? 0 : legacyFontSize) + gapY / 2,
  ];
}

export interface WatermarkLayoutInput {
  gapX?: number | undefined;
  gapY?: number | undefined;
  gap?: [number, number] | undefined;
  width?: number | undefined;
  height?: number | undefined;
  offsetLeft?: number | undefined;
  offsetTop?: number | undefined;
  offset?: [number, number] | undefined;
  fontSize?: number | undefined;
  image?: string | undefined;
  content?: string | string[] | undefined;
}

export interface WatermarkLayoutResult {
  gap: [number, number];
  width: number;
  height: number;
  offset: [number, number];
  fontSize: number;
}

export function computeWatermarkLayout({
  gapX = 212,
  gapY = 222,
  gap,
  width = 120,
  height = 64,
  offsetLeft,
  offsetTop,
  offset,
  fontSize = 16,
  image,
  content,
}: WatermarkLayoutInput): WatermarkLayoutResult {
  const mergedGap: [number, number] = gap || [gapX, gapY];
  const mergedFontSize = getNumberValue(fontSize, 16);
  const estimatedContentWidth = image ? width : getEstimatedContentWidth(content, mergedFontSize);
  const mergedWidth = image ? width : Math.max(width, estimatedContentWidth);
  const mergedOffset: [number, number] =
    offset ||
    getLegacyOffset({
      gapX: mergedGap[0],
      gapY: mergedGap[1],
      offsetLeft,
      offsetTop,
      fontSize: mergedFontSize,
      width: mergedWidth,
      contentWidth: estimatedContentWidth || mergedWidth,
      image,
    });

  return {
    gap: mergedGap,
    width: mergedWidth,
    height,
    offset: mergedOffset,
    fontSize: mergedFontSize,
  };
}
