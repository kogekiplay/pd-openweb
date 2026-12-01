import { createContext } from 'react';

export interface TableDimensionAdapter {
  densityKey: string;
  resolveRowHeight: (baseRowHeight: number, rowHeightEnum?: number) => number;
  resolveHeadHeight?: (baseHeadHeight: number) => number;
}

export const TableDimensionAdapterContext = createContext<TableDimensionAdapter | null>(null);
