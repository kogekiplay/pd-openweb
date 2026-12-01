import type { TableDimensionAdapter } from 'src/common/theme/tableDensityContext';
import type { DesktopDensity } from './preferences';

export const DESKTOP_GRID_ROW_HEIGHTS: Readonly<Record<DesktopDensity, number>> = Object.freeze({
  compact: 32,
  default: 38,
  comfortable: 44,
});

export const DESKTOP_GRID_HEAD_HEIGHTS: Readonly<Record<DesktopDensity, number>> = Object.freeze({
  compact: 32,
  default: 36,
  comfortable: 40,
});

const CLASSIC_SINGLE_ROW_HEIGHT = 34;
const CLASSIC_BASE_HEAD_HEIGHT = 34;

function buildAdapter(density: DesktopDensity): TableDimensionAdapter {
  const rowHeight = DESKTOP_GRID_ROW_HEIGHTS[density];
  const headHeight = DESKTOP_GRID_HEAD_HEIGHTS[density];
  return Object.freeze({
    densityKey: density,
    resolveRowHeight(baseRowHeight: number, rowHeightEnum?: number): number {
      if (baseRowHeight === CLASSIC_SINGLE_ROW_HEIGHT && (rowHeightEnum === undefined || rowHeightEnum === 0)) {
        return rowHeight;
      }
      return baseRowHeight;
    },
    resolveHeadHeight(baseHeadHeight: number): number {
      return baseHeadHeight === CLASSIC_BASE_HEAD_HEIGHT ? headHeight : baseHeadHeight;
    },
  });
}

const ADAPTERS: Readonly<Record<DesktopDensity, TableDimensionAdapter>> = Object.freeze({
  compact: buildAdapter('compact'),
  default: buildAdapter('default'),
  comfortable: buildAdapter('comfortable'),
});

export function createDesktopTableDimensionAdapter(density: DesktopDensity): TableDimensionAdapter {
  return ADAPTERS[density] ?? ADAPTERS.default;
}
