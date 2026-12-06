import { Dialog } from 'ming-ui';
import CreateAppEntryContent from './CreateAppEntryContent';

interface Props {
  actions?: ReadonlyArray<{ variant?: string; hidden?: boolean; disabled?: boolean; onClick?: () => void }> | undefined;
  showAi?: boolean | undefined;
  projectId?: string | undefined;
  onAiSubmit?: ((text: string, attachments: never[]) => void) | undefined;
  onClose?: (() => void) | undefined;
}

export default function CreateAppEntryDialog(props: Props) {
  const { actions = [], showAi = true, projectId, onAiSubmit = () => {}, onClose = () => {} } = props;

  return (
    <Dialog visible title={_l('创建应用')} width={800} footer={null} onCancel={onClose}>
      <CreateAppEntryContent
        actions={actions}
        showAi={showAi}
        projectId={projectId}
        onAiSubmit={onAiSubmit}
        onClose={onClose}
      />
    </Dialog>
  );
}
