import styled from 'styled-components';
import { Modal } from 'ming-ui';
import { RecordInfoModal as MobileRecordInfoModal } from 'mobile/Record';
import RecordInfoWrapper from 'worksheet/common/recordInfo/RecordInfoWrapper';
import { browserIsMobile } from 'src/utils/common';

const RecordCon = styled.div`
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
  margin: 0px auto;
  position: relative;

  .recordDetailHeader {
    padding: var(--space-5) var(--space-6);
    font-size: 17px;
    font-weight: 600;
  }

  .workSheetRecordInfo {
    flex: 1;
    min-height: 0;
    box-shadow: none;

    .ant-pro-layout-watermark-wrapper {
      position: unset !important;
    }
    .recordHeader {
      display: none;
    }
    .recordInfoForm {
      .recordInfoFormHeader {
        display: none;
      }
    }
  }
`;

interface RecordDetailProps {
  isEdit?: boolean | undefined;
  publicWorksheetInfo: { worksheetId: string; appId: string };
  onClose: () => void;
  rowId: string;
  onRefreshList: (recordId: string, data: unknown) => void;
}

export default function RecordDetail(props: RecordDetailProps) {
  const { isEdit, publicWorksheetInfo, onClose, rowId, onRefreshList } = props;
  const { worksheetId, appId } = publicWorksheetInfo;

  return browserIsMobile() ? (
    <MobileRecordInfoModal
      className="full"
      visible
      appId={appId}
      worksheetId={worksheetId}
      rowId={rowId}
      editable={isEdit}
      hideOtherOperate={isEdit}
      onClose={onClose}
      updateSuccess={(recordIds: string[], data: unknown) => onRefreshList(recordIds[0]!, data)}
    />
  ) : (
    <Modal visible type="fixed" bodyStyle={{ padding: '0' }} width={1100} onCancel={onClose}>
      <RecordCon>
        <div className="recordDetailHeader">{isEdit ? _l('修改记录') : _l('查看记录')}</div>
        <RecordInfoWrapper
          notDialog
          from={2}
          appId={appId}
          worksheetId={worksheetId}
          allowEdit={isEdit}
          recordId={rowId}
          updateSuccess={(recordIds: string[], data: unknown) => onRefreshList(recordIds[0]!, data)}
        />
      </RecordCon>
    </Modal>
  );
}
