import { Dialog, LoadDiv } from 'ming-ui';
import functionWrap from 'ming-ui/components/FunctionWrap';
import retryableComponent from 'src/utils/retryableComponent';
import type { ExportAttachmentProps } from './ExportAttachmentDialog';

const ExportAttachment = retryableComponent<ExportAttachmentProps>(
  () => import(/* webpackChunkName: "export-attachment-dialog" */ './ExportAttachmentDialog'),
  {
    placeholder: ({ onCancel }) => (
      <Dialog visible title={_l('批量导出附件')} footer={null} onCancel={onCancel}>
        <LoadDiv />
      </Dialog>
    ),
    dismiss: ({ onCancel }) => onCancel(),
  },
);

function ExportAttachmentBoundary(props: ExportAttachmentProps) {
  return (
    <div className="Fixed" style={{ bottom: 0, zIndex: 1100 }}>
      <ExportAttachment {...props} />
    </div>
  );
}

export const exportAttachment = (props: Omit<ExportAttachmentProps, 'onCancel'> & { onCancel?: () => void }) =>
  functionWrap(ExportAttachmentBoundary, props);
