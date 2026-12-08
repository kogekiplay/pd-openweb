import { createPortal } from 'react-dom';
import { Dialog, LoadDiv } from 'ming-ui';
import createRootWithAntdConfig from 'src/common/theme/createRootWithAntdConfig';
import retryableComponent from 'src/utils/retryableComponent';
import type { ErrorDialogProps } from './ErrorDialogContent';

const ErrorDialog = retryableComponent<ErrorDialogProps & { dismiss: () => void }>(
  () => import(/* webpackChunkName: "excel-import-error-dialog" */ './ErrorDialogContent'),
  {
    placeholder: ({ dismiss }) => (
      <Dialog visible title={_l('错误报告')} footer={null} onCancel={dismiss}>
        <LoadDiv />
      </Dialog>
    ),
    dismiss: ({ dismiss }) => dismiss(),
  },
);

export default function openErrorDialog({ fileKey, isBatch, isAttachment }: ErrorDialogProps) {
  const root = createRootWithAntdConfig(document.createElement('div'));

  // The root's container is detached. The shared loader's retry controls need a visible host.
  root.render(
    createPortal(
      <div className="Fixed" style={{ bottom: 0, zIndex: 1100 }}>
        <ErrorDialog fileKey={fileKey} isBatch={isBatch} isAttachment={isAttachment} dismiss={() => root.unmount()} />
      </div>,
      document.body,
    ),
  );
  return root;
}
