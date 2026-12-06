import { useEffect, useState } from 'react';
import { Button, ConfigProvider, Modal } from 'antd';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import Files from './index';

const Footer = styled.div`
  .ant-btn-link {
    color: var(--color-text-tertiary);
    &:hover {
      color: var(--color-link-hover);
    }
  }
  .ant-btn-primary {
    padding: 0 var(--space-4);
    &:hover {
      border-color: var(--color-primary-dark);
      background-color: var(--color-primary-dark);
    }
  }
`;

type FilesProps = React.ComponentProps<typeof Files>;
type FileEditModalProps = {
  visible?: boolean | undefined;
  [key: string]: unknown;
  onCancel: () => void;
  from?: FilesProps['from'];
  isDeleteFile?: FilesProps['isDeleteFile'];
  filesProps: FilesProps & {
    attachmentData: NonNullable<FilesProps['attachmentData']>;
    onChangeAttachmentData: NonNullable<FilesProps['onChangeAttachmentData']>;
  };
};

export default (props: FileEditModalProps) => {
  const { visible, onCancel } = props;
  const { from, isDeleteFile, filesProps } = props;
  const [flag, setFlag] = useState<string | FileEditModalProps['filesProps']['attachmentData']>('');
  // const [attachments, onChangeAttachments] = useState(filesProps.attachments);
  // const [knowledgeAtts, onChangeKnowledgeAtts] = useState(filesProps.knowledgeAtts);
  const [attachmentData, onChangeAttachmentData] = useState(filesProps.attachmentData);
  const isShare = md.global.Account.isPortal || _.get(window, 'shareState.shareId');

  useEffect(() => {
    onChangeAttachmentData(filesProps.attachmentData);
  }, [filesProps.attachmentData]);

  const renderFooter = () => {
    return (
      <ConfigProvider button={{ autoInsertSpace: false }}>
        <Footer className="mTop5 mBottom5">
          <Button type="link" onClick={onCancel}>
            {_l('取消')}
          </Button>
          <Button
            type="primary"
            onClick={() => {
              // filesProps.onChangedAllFiles({
              //   attachments,
              //   knowledgeAtts,
              //   attachmentData
              // });
              filesProps.onChangeAttachmentData(attachmentData);
              onCancel();
            }}
          >
            {_l('确定')}
          </Button>
        </Footer>
      </ConfigProvider>
    );
  };

  return (
    (<Modal
      title={_l('附件编辑')}
      width={1080}
      open={visible!}
      centered={true}
      destroyOnHidden={true}
      closeIcon={<Icon icon="close" className="Font20 pointer textTertiary" />}
      footer={isShare || !filesProps.attachmentData.length ? null : renderFooter()}
      onCancel={onCancel}
    >
      <Files
        {...filesProps}
        showType={'1'}
        isDeleteFile={isDeleteFile}
        from={from}
        flag={flag}
        // attachments={attachments}
        // knowledgeAtts={knowledgeAtts}
        attachmentData={attachmentData}
        // onChangeAttachments={onChangeAttachments}
        // onChangeKnowledgeAtts={onChangeKnowledgeAtts}
        onChangeAttachmentData={(res: FileEditModalProps['filesProps']['attachmentData']) => {
          setFlag(res);
          onChangeAttachmentData(res);
        }}
      />
    </Modal>)
  );
};
