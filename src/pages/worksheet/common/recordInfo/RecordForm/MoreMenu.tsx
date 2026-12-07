import PropTypes from 'prop-types';
import { Icon } from 'ming-ui';
import addRecord from 'worksheet/common/newRecord/addRecord';
import RecordOperate from 'worksheet/components/RecordOperate';
import { handleRowData } from 'src/utils/record';
import IconBtn from './IconBtn';

type MoreMenuProps = {
  recordbase: {
    from?: number;
    isCharge?: boolean;
    appId: string;
    worksheetId: string;
    viewId?: string;
    recordId: string;
    workId?: string;
    instanceId?: string;
  };
  recordinfo: {
    allowDelete?: boolean;
    formData?: import('src/utils/controlTypes').FormControl[];
    projectId?: string;
    allowAdd?: boolean;
    roleType?: number;
    allowEdit?: boolean;
    advancedSetting?: { print_count_enabled?: string };
  };
  btnDisable?: boolean | undefined;
  sheetSwitchPermit?: unknown;
  onButtonClick?: (...args: unknown[]) => void;
  onDelete?: (...args: unknown[]) => void;
  reloadRecord?: (...args: unknown[]) => void;
  onUpdate?: (...args: unknown[]) => void;
  handleAddSheetRow: (record: Record<string, unknown>, recordId: string) => void;
  hideRecordInfo?: () => void;
  hideFav?: boolean | undefined;
  isDraft?: boolean | undefined;
  printCharge?: boolean | undefined;
  isRecordLock?: boolean | undefined;
  updateRecordLock?: (...args: unknown[]) => void;
};

export default function MoreMenu(props: MoreMenuProps) {
  const {
    recordbase,
    btnDisable,
    recordinfo,
    sheetSwitchPermit,
    onButtonClick,
    onDelete,
    reloadRecord,
    onUpdate,
    handleAddSheetRow,
    hideRecordInfo,
    hideFav,
    isDraft,
    printCharge,
    isRecordLock,
    updateRecordLock,
  } = props;
  const { from, isCharge, appId, worksheetId, viewId, recordId, workId, instanceId } = recordbase;
  const { allowDelete, formData, projectId, allowAdd, roleType } = recordinfo;

  return (
    <RecordOperate
      printCharge={printCharge}
      printCountEnabled={recordinfo.advancedSetting?.print_count_enabled === '1'}
      from={from}
      hideFav={hideFav}
      showDeleteHr={false}
      shows={[
        'share',
        'share',
        'print',
        'copy',
        'copyId',
        'editform',
        'recreate',
        'openinnew',
        'fav',
        'lock',
        'version',
      ]}
      isCharge={isCharge}
      isAdmin={roleType === 2}
      allowDelete={allowDelete}
      allowCopy={allowAdd && recordinfo.allowEdit}
      allowCopyId={!isDraft && !window.isPublicApp && !window.shareState?.shareId && !md.global.Account.isPortal}
      allowRecreate={allowAdd}
      projectId={projectId}
      appId={appId}
      viewId={viewId}
      worksheetId={worksheetId}
      recordId={recordId}
      workId={workId}
      instanceId={instanceId}
      formdata={formData}
      btnDisable={btnDisable}
      defaultCustomButtons={[]}
      sheetSwitchPermit={sheetSwitchPermit}
      onDelete={onDelete}
      onButtonClick={onButtonClick}
      reloadRecord={reloadRecord}
      onUpdate={onUpdate}
      onCopySuccess={handleAddSheetRow}
      hideRecordInfo={hideRecordInfo}
      isDraft={isDraft}
      printBtnType={2}
      isRecordLock={isRecordLock}
      updateRecordLock={updateRecordLock}
      onRecreate={() => {
        handleRowData({
          rowId: recordId,
          worksheetId: worksheetId,
          columns: formData!,
        }).then(res => {
          const { defaultData, defcontrols } = res!;
          addRecord({
            worksheetId,
            appId,
            viewId,
            defaultFormData: defaultData,
            defaultFormDataEditable: true,
            directAdd: false,
            writeControls: defcontrols,
            isDraft,
            onAdd: (record: Record<string, unknown>) => {
              handleAddSheetRow({ ...record }, recordId);
              alert(_l('创建成功'));
            },
          });
        });
      }}
    >
      <IconBtn className="moreBtn Hand Font22 mLeft10">
        <Icon icon="more_horiz" className="hoverColorPrimary" />
      </IconBtn>
    </RecordOperate>
  );
}

MoreMenu.propTypes = {
  recordbase: PropTypes.shape({}),
  btnDisable: PropTypes.shape({}),
  recordinfo: PropTypes.shape({}),
  sheetSwitchPermit: PropTypes.arrayOf(PropTypes.shape({})),
  reloadRecord: PropTypes.func,
  onDelete: PropTypes.func,
  onUpdate: PropTypes.func,
  onButtonClick: PropTypes.func,
};
