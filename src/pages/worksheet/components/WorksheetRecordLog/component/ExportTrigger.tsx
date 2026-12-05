import type { MomentInput } from 'moment';
import { useState } from 'react';
import Trigger from '@rc-component/trigger';
import moment from 'moment';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import DownloadAjax from 'src/api/download';
import { buriedUpgradeVersionDialog } from 'src/components/upgradeVersion';
import { VersionProductType } from 'src/utils/enum';
import { getFeatureStatus } from 'src/utils/project';

const EXPORT_OPTIONS = [
  {
    label: 'Excel',
    value: '1',
    icon: 'new_excel',
  },
  {
    label: 'PDF',
    value: '2',
    icon: 'pdf',
  },
];

const Wrap = styled.div`
  width: 220px;
  padding: var(--space-1) 0;
  background: var(--color-background-primary);
  border-radius: var(--radius-sm);
  box-shadow: var(--shadow-lg);
  overflow: hidden;
  .exportItem {
    padding: 0 var(--space-5);
    line-height: 44px;
    .Icon {
      color: var(--color-text-secondary);
    }
    &:hover {
      background: var(--color-primary-solid);
      color: var(--color-white);
      .Icon {
        color: var(--color-white);
      }
    }
  }
`;

interface Props {
  worksheetId?: string | undefined;
  rowId?: string | undefined;
  projectId?: string | undefined;
  filters?: {
    opeartorIds?: (string | undefined)[] | undefined;
    controlIds?: (string | undefined)[] | undefined;
    startDate?: MomentInput;
    endDate?: MomentInput;
    requestType?: number | undefined;
  } | undefined;
}

export default function ExportTrigger(props: Props) {
  const { worksheetId, rowId, filters = {}, projectId } = props;
  const [visible, setVisible] = useState(false);
  const featureStatus = getFeatureStatus(projectId, VersionProductType.batchDownloadFiles);

  const onExport = (type: string) => {
    setVisible(!visible);
    DownloadAjax.exportWorksheetOperationLogs({
      worksheetId,
      rowId,
      fileType: type,
      ...filters,
      startDate: filters.startDate ? moment(filters.startDate).format('YYYY-MM-DD HH:mm:ss') : undefined,
      endDate: filters.endDate ? moment(filters.endDate).format('YYYY-MM-DD HH:mm:ss') : undefined,
    }).then(res => {
      if (!res) alert(_l('导出失败', 3));
    });
  };

  const changeVisible = (value: boolean) => {
    if (value === true && featureStatus === '2') {
      buriedUpgradeVersionDialog(projectId, VersionProductType.batchDownloadFiles);
      return;
    }

    setVisible(value);
  };

  return (
    <Trigger
      popupVisible={visible}
      onPopupVisibleChange={changeVisible}
      action={['click']}
      popupAlign={{ points: ['tr', 'br'], offset: [0, 5] }}
      popup={
        <Wrap>
          {EXPORT_OPTIONS.map(l => (
            <div
              className="exportItem Hand valignWrapper"
              key={`recordLogExport-${l.label}`}
              onClick={() => onExport(l.value)}
            >
              <Icon icon={l.icon} className="Font18 mRight8" />
              {l.label}
            </div>
          ))}
        </Wrap>
      }
    >
      <span className="selectDate">
        <Icon icon="download" />
        {featureStatus === '2' && (
          <Icon icon="auto_awesome" className="mLeft8" style={{ color: 'var(--color-warning)' }} />
        )}
      </span>
    </Trigger>
  );
}
