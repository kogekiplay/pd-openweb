import { useCallback, useMemo } from 'react';
import { sum } from 'lodash';
import type { FormControl } from 'src/utils/controlTypes';

function getDefaultWidth(control: TableColumn) {
  if ((control.type === 2 || control.type === 1) && control.attribute === 1) {
    return 350;
  }

  return 150;
}

type TableColumn = Pick<FormControl, 'controlId' | 'width' | 'appendWidth' | 'attribute'> & { type?: number | string | undefined };

type Props = {
  width: number;
  xIsScroll?: boolean | undefined;
  visibleControls?: readonly TableColumn[] | undefined;
  sheetColumnWidths?: Record<string, number> | undefined;
};

export default function useTableWidth(props: Props) {
  const { width, xIsScroll, visibleControls = [], sheetColumnWidths = {} } = props;
  const sumControlWidth = useCallback(
    (controls: readonly TableColumn[]) =>
      sum(
        controls.map(
          (control: TableColumn) =>
            (sheetColumnWidths[control.controlId!] ||
              control.width ||
              ((control.type === 2 || control.type === 1) && control.attribute === 1 && 350) ||
              0) + (control.appendWidth || 0),
        ),
      ),
    [sheetColumnWidths],
  );
  const summedWidth = useMemo(
    () => sumControlWidth(visibleControls.map((c: TableColumn) => ({ ...c, width: c.width || getDefaultWidth(c) }))),
    [visibleControls, sheetColumnWidths],
  );
  const averageWidth = useMemo(
    () =>
      summedWidth < width &&
      Math.floor(
        (width - sumControlWidth(visibleControls)) /
          visibleControls.filter(
            (c: TableColumn) => !(sheetColumnWidths[c.controlId!] || c.width || ((c.type === 2 || c.type === 1) && c.attribute === 1)),
          ).length,
      ),
    [width, summedWidth],
  );
  const getWidth = useCallback(
    (index: number) => {
      const control = visibleControls[index] || {};
      return (
        (control.width ||
          sheetColumnWidths[control.controlId!] ||
          ((control.type === 2 || control.type === 1) && control.attribute === 1 && 350) ||
          (!xIsScroll && averageWidth) ||
          getDefaultWidth(control)) + (control.appendWidth || 0)
      );
    },
    [visibleControls, sheetColumnWidths, averageWidth],
  );
  return getWidth;
}
