import { Dialog, RichText } from 'ming-ui';
import './editAgreementOrPrivacy.less';

interface AgreementEditorProps {
  type?: number | null | undefined;
  data?: string | undefined;
  show: boolean;
  onChange: (value: string) => void;
  setShow: () => void;
}

export default function EditAgreementOrPrivacy(props: AgreementEditorProps) {
  const { onChange, setShow } = props;

  return (
    <Dialog
      title={props.type === 0 ? _l('用户协议') : _l('隐私政策')}
      bodyClass="EditAgreementOrPrivacy"
      width={800}
      onCancel={setShow}
      footer={''}
      visible={props.show}
    >
      <RichText
        minHeight={600}
        showTool={true}
        className="mdEditorContent"
        data={props.data || ''}
        onActualSave={(value: string) => onChange(value)}
      />
    </Dialog>
  );
}
