import { flushSync } from 'react-dom';
import CellControl from 'worksheet/components/CellControls';
import { currentThemeSeed } from 'src/common/theme/applyThemeVars';
import createRootWithAntdConfig from 'src/common/theme/createRootWithAntdConfig';
import { resolveStandaloneAntdTheme } from 'src/common/theme/standaloneRootHost';
import type { FormControl, RecordRow } from 'src/utils/controlTypes';
import type { SheetColumnStyle } from 'src/utils/worksheetTypes';

export { preloadCellControls } from 'worksheet/components/CellControls';

export default function getTableColumnWidth(
  tableDom = document.querySelector('.sheetViewTable'),
  rows: readonly RecordRow[],
  control: FormControl,
  columnStyle: SheetColumnStyle | undefined,
  worksheetId: string | undefined,
): number {
  if (!rows.length) return 75;

  const container = document.createElement('div');
  let root: ReturnType<typeof createRootWithAntdConfig> | undefined;
  try {
    let result = 60;
    container.style.display = 'inline-block';
    container.style.position = 'relative';
    container.style.zIndex = '999';
    container.style.backgroundColor = 'var(--color-background-primary)';
    container.style.top = '0px';
    container.style.left = '0px';
    if (control.type === 29) {
      container.style.width = '200px';
    } else {
      container.style.maxWidth = '600px';
    }
    const measurementRoot = createRootWithAntdConfig(container, {
      theme: resolveStandaloneAntdTheme(currentThemeSeed()),
    });
    root = measurementRoot;
    (tableDom || document.body).appendChild(container);

    rows.forEach((row, index) => {
      flushSync(() => {
        measurementRoot.render(
          <CellControl
            key={index}
            cell={{ ...control, value: row[control.controlId === undefined ? 'undefined' : control.controlId] }}
            columnStyle={columnStyle}
            worksheetId={worksheetId}
            row={row}
            isCharge={false}
          />,
        );
      });
      const child = container.firstElementChild;
      const width = !child ? 150 : child instanceof HTMLElement ? child.offsetWidth : undefined;
      if (width !== undefined) result = Math.max(result, Math.min(width, 600));
    });
    return Math.ceil(result) + 15;
  } catch (err) {
    console.log(err);
    return 150;
  } finally {
    try {
      root?.unmount();
    } finally {
      container.remove();
    }
  }
}

export function getMaxControlNameWidthOfControls(controls: readonly FormControl[]): number {
  function getControlNameWidth(control: FormControl): number {
    if (!document.body) {
      return 60;
    }
    const conForRender = document.createElement('div');
    conForRender.style.zIndex = '-1';
    conForRender.style.display = 'inline-block';
    conForRender.style.position = 'absolute';
    conForRender.style.top = '-10000px';
    conForRender.style.left = '-10000px';
    conForRender.style.maxWidth = '320px';
    conForRender.style.backgroundColor = 'var(--color-background-primary)';
    conForRender.style.fontWeight = 'bold';
    conForRender.style.fontSize = '13';
    conForRender.innerText = String(control.controlName);
    document.body.appendChild(conForRender);
    let width = conForRender.offsetWidth;
    conForRender.remove();
    if (width < 60) {
      width = 60;
    }

    width = width + 12 * 2 + 15;
    if (width > 320) {
      width = 320;
    }

    return width;
  }

  let result = 60;
  controls.forEach((control: FormControl) => {
    const widthOfControl = getControlNameWidth(control);

    if (widthOfControl > result) {
      result = widthOfControl;
    }
  });
  return result;
}
