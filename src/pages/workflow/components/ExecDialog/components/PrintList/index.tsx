import { Fragment, useEffect, useState } from 'react';
import Trigger from '@rc-component/trigger';
import styled from 'styled-components';
import { v4 as uuidv4 } from 'uuid';
import { Icon, MenuItem } from 'ming-ui';
import webCacheAjax from 'src/api/webCache';
import sheetAjax from 'src/api/worksheet';
import { handleSystemPrintRecord } from 'worksheet/common/recordInfo/RecordForm/PrintList.jsx';
import { buriedUpgradeVersionDialog } from 'src/components/upgradeVersion';
import { pathCompletion } from 'src/utils/common';
import { VersionProductType } from 'src/utils/enum';
import { getFeatureStatus } from 'src/utils/project';
import { getApprovalPrintMode, printRequestKey, selectPrintTemplates } from './printOptions';

const MenuBox = styled.div`
  max-width: 280px;
  padding: 5px 0;
  border-radius: var(--radius-sm);
  background: var(--color-background-primary);
  box-shadow: var(--shadow-lg);
  max-height: 500px;
  overflow-y: scroll;
  .icon-new_word {
    color: var(--color-primary) !important;
  }
  .icon-new_excel {
    color: var(--color-success) !important;
  }
  .icon-doc {
    color: var(--color-text-secondary) !important;
  }
  .actionText {
    margin-left: var(--space-5);
  }
  .printListLine {
    width: 100%;
    height: 1px;
    background: var(--color-background-secondary);
    margin: 5px 0;
  }
`;

interface PrintTemplate {
  id: string;
  name: string;
  describe: string;
  entityName: string;
  allowEditAfterPrint?: boolean | undefined;
}

interface ApprovalPrintProps {
  data: { app: { id: string }; printList?: PrintTemplate[] | undefined; disabledPrint?: boolean | undefined };
  worksheetId: string;
  rowId: string;
  projectId?: string | undefined;
  instanceId?: string | undefined;
  workId?: string | undefined;
  viewId?: string | undefined;
  systemPrintEnabled?: boolean | undefined;
  onClose: () => void;
}
type PrintMenuProps = Pick<ApprovalPrintProps, 'onClose'> & Partial<ApprovalPrintProps>;

/**
 * 系统打印
 */
const systemPrint = (props: PrintMenuProps) => {
  const { projectId, instanceId, rowId, workId, data, worksheetId, onClose } = props as ApprovalPrintProps;
  const appId = data.app.id;
  // The legacy printer omits unused options from its destructured call.
  handleSystemPrintRecord({
    printId: '',
    isDefault: true, // 系统打印模板
    worksheetId,
    projectId,
    recordId: rowId,
    rowIds: [rowId],
    getType: 9,
    appId,
    instanceId,
    workId,
  } as unknown as Parameters<typeof handleSystemPrintRecord>[0]);

  onClose();
};

/**
 * 模板打印
 */
const templatePrint = async (props: PrintMenuProps, item: PrintTemplate) => {
  const { projectId, data, worksheetId, rowId, viewId, onClose } = props as ApprovalPrintProps;
  const { id, name, describe, entityName, allowEditAfterPrint } = item;
  const featureType = getFeatureStatus(projectId, VersionProductType.wordPrintTemplate);

  if (describe !== '0' && featureType === '2') {
    buriedUpgradeVersionDialog(projectId, VersionProductType.wordPrintTemplate);
    return;
  }

  const printData = {
    printId: id,
    isDefault: describe === '0', // 系统打印模板
    worksheetId,
    projectId,
    rowIds: [rowId],
    getType: 1,
    viewId: viewId,
    appId: data.app.id,
    name,
    fileTypeNum: parseInt(describe),
    allowDownloadPermission: parseInt(entityName),
    allowEditAfterPrint: allowEditAfterPrint,
  };
  const printKey = uuidv4();

  try {
    await webCacheAjax.add({
      key: `${printKey}`,
      value: JSON.stringify(printData),
      moduleType: 1,
    });
  } catch {
    return;
  }

  window.open(pathCompletion(`/printForm/${data.app.id}/worksheet/preview/print/${printKey}`));

  onClose();
};

const EMPTY_TEMPLATES: PrintTemplate[] = [];
export default (props: PrintMenuProps) => {
  const { data, worksheetId, rowId, systemPrintEnabled } = props as ApprovalPrintProps;
  const templates = data.printList || EMPTY_TEMPLATES;
  const canSystemPrint = systemPrintEnabled && !data.disabledPrint;
  const key = printRequestKey(worksheetId, rowId, templates);
  const [loaded, setLoaded] = useState<{ key: string; items: PrintTemplate[] }>({ key: '', items: [] });
  const printList = loaded.key === key ? loaded.items : [];
  const mode = getApprovalPrintMode(canSystemPrint!, printList.length);

  useEffect(() => {
    if (!key) return undefined;
    let active = true;
    sheetAjax
      .getPrintList({ worksheetId, rowIds: [rowId].filter(Boolean) })
      .then(result => {
        if (active) setLoaded({ key, items: selectPrintTemplates(templates, Array.isArray(result) ? result : []) });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [worksheetId, rowId, key, templates]);

  if (mode === 'hidden') return null;

  if (mode === 'system' || mode === 'template') {
    return (
      <MenuItem onClick={() => (mode === 'system' ? systemPrint(props) : templatePrint(props, printList[0]!))}>
        <Icon icon="print" />
        <span className="actionText">{_l('打印')}</span>
      </MenuItem>
    );
  }

  return (
    <Trigger
      popupClassName="workflowExecPrintTrigger"
      action={['hover']}
      mouseEnterDelay={0.1}
      popupAlign={{ points: ['br', 'tr'], offset: [-180, 41], overflow: { adjustX: 1, adjustY: 2 } }}
      popup={
        <MenuBox>
          {printList.map(o => (
            <MenuItem key={o.id} onClick={() => templatePrint(props, o)}>
              <Icon icon={o.describe === '2' ? 'new_word' : o.describe === '5' ? 'new_excel' : 'doc'} />
              <span className="actionText">{o.name}</span>
            </MenuItem>
          ))}
          {!!printList.length && canSystemPrint && <div className="printListLine" />}
          {canSystemPrint && (
            <Fragment>
              <div className="mBottom5 mTop10 mLeft16 textTertiary Font12">{_l('系统默认打印')}</div>
              <MenuItem onClick={() => systemPrint(props)}>{_l('打印记录')}</MenuItem>
            </Fragment>
          )}
        </MenuBox>
      }
    >
      <MenuItem>
        <Icon icon="print" />
        <span className="actionText">{_l('打印')}</span>
        <Icon icon="arrow-right-tip" style={{ position: 'absolute', right: 10, left: 'initial' }} />
      </MenuItem>
    </Trigger>
  );
};
