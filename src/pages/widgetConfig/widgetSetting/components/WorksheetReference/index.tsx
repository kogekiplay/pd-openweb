import { Fragment } from 'react';
import cx from 'classnames';
import { Dialog, LoadDiv } from 'ming-ui';
import functionWrap from 'ming-ui/components/FunctionWrap';
import retryableComponent from 'src/utils/retryableComponent';
import type { WorksheetReferenceProps } from './WorksheetReferenceDialog';
import '../../../styled/style.less';

type DialogProps = WorksheetReferenceProps & { onCancel: () => void };
const WorksheetReferenceDialog = retryableComponent<DialogProps>(
  () => import(/* webpackChunkName: "worksheet-reference-dialog" */ './WorksheetReferenceDialog'),
  {
    placeholder: ({ onCancel }) => (
      <Dialog visible title={_l('查看引用')} footer={null} onCancel={onCancel}>
        <LoadDiv />
      </Dialog>
    ),
    dismiss: ({ onCancel }) => onCancel(),
  },
);

function WorksheetReferenceBoundary(props: DialogProps) {
  return (
    <div className="Fixed" style={{ bottom: 0, zIndex: 1100 }}>
      <WorksheetReferenceDialog {...props} />
    </div>
  );
}

export function renderDialog(opts: WorksheetReferenceProps) {
  functionWrap(WorksheetReferenceBoundary, opts);
}

export default function WorksheetReference(props: WorksheetReferenceProps) {
  return (
    <Fragment>
      <span
        className={cx('Font13 colorPrimary hoverColorPrimaryDark pointer Normal', props.className)}
        onClick={e => {
          e.stopPropagation();
          renderDialog(props);
        }}
      >
        {_l('查看引用')}
      </span>
    </Fragment>
  );
}
