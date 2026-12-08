import { createElement } from 'react';
import { Dialog, LoadDiv } from 'ming-ui';
import functionWrap from 'ming-ui/components/FunctionWrap';
import retryableComponent from 'src/utils/retryableComponent';

type BoundaryProps = { onClose: () => void };
const ExportSheet = retryableComponent<BoundaryProps>(
  () => import(/* webpackChunkName: "export-sheet-dialog" */ './ExportSheet'),
  {
    placeholder: ({ onClose }) =>
      createElement(Dialog, { visible: true, title: _l('导出记录'), footer: null, onCancel: onClose }, createElement(LoadDiv)),
    dismiss: ({ onClose }) => onClose(),
  },
);

function ExportSheetBoundary(props: BoundaryProps) {
  return createElement('div', { className: 'Fixed', style: { bottom: 0, zIndex: 1100 } }, createElement(ExportSheet, props));
}

export default (props: Parameters<typeof functionWrap>[1]) => functionWrap(ExportSheetBoundary, { ...props });
