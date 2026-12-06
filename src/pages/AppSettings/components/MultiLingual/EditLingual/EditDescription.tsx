import { Fragment, useState } from 'react';
import { Input, Modal } from 'antd';
import { RichText } from 'ming-ui';
import EditAppIntro from 'src/pages/PageHeader/AppPkgHeader/AppDetail/EditIntro';
import { filterHtmlTag } from '../util';

interface EditDescriptionProps {
  value?: string | undefined;
  originalValue?: string | undefined;
  onChange: { change(value: string | undefined): void }['change'];
  title: string;
}

export default function (props: EditDescriptionProps) {
  const { value, originalValue, onChange, title } = props;
  const [editAppIntroVisible, setEditAppIntroVisible] = useState(false);

  return (
    <Fragment>
      <Input.TextArea
        readOnly={true}
        style={{ resize: 'none' }}
        className="flex pointer"
        value={filterHtmlTag(value)}
        placeholder={_l('点击输入内容')}
        onClick={() => setEditAppIntroVisible(true)}
      />
      <Modal
        centered={true}
        zIndex={1000}
        width={1600}
        footer={null}
        destroyOnHidden={true}
        className="appIntroDialog appMultilingualDialog"
        wrapClassName="appIntroDialogWrapCenter"
        open={editAppIntroVisible}
        {...({ onClose: () => setEditAppIntroVisible(false) } as { onClose: () => void; onCancel?: () => void })}
        styles={{ mask: { backgroundColor: 'var(--color-background-overlay)' }, body: { padding: 0 } }}
        closable={false}
        // closeIcon={<Icon icon="close" />}
      >
        <EditAppIntro
          title={title || _l('应用说明')}
          description={value}
          permissionType={100}
          isEditing={true}
          showRemark={false}
          cacheKey="appMultilingual"
          renderLeftContent={() => (
            <RichText
              data={originalValue}
              className="editorContent mdEditorContent"
              disabled={true}
              showTool={false}
              changeSetting={false}
            />
          )}
          onSave={({ description }) => {
            onChange(description || undefined);
            setEditAppIntroVisible(false);
          }}
          onCancel={() => setEditAppIntroVisible(false)}
        />
      </Modal>
    </Fragment>
  );
}
