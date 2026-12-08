import { useEffect, useMemo, useRef, useState } from 'react';
import { find, get, isEmpty, isFunction, omit, some } from 'lodash';
import PropTypes from 'prop-types';
import styled from 'styled-components';
import { LoadDiv, Modal } from 'ming-ui';
import worksheetApi from 'src/api/worksheet';
import ControlSelect from 'worksheet/components/ControlSelect';
import useApi from 'worksheet/hooks/useApi';
import { formatControlToServer } from 'src/components/Form/core/utils';
import { controlBatchCanEdit } from 'src/utils/control';
import { checkCellIsEmpty } from 'src/utils/control';
import type { FormControl, RecordRow } from 'src/utils/controlTypes';
import { replaceControlsTranslateInfo } from 'src/utils/translate';
import { getGroupControlId } from 'src/utils/worksheet';
import { getEditType, handleBatchUpdateRecords } from './controller';
import EditControlItem from './EditControlItem';

const Con = styled.div`
  padding: var(--space-4) 23px;
  .addFilterCondition {
    display: inline-block;
  }
  .location {
    margin-bottom: 30px;
  }
`;

const Title = styled.div`
  font-size: 17px;
  color: var(--color-text-title);
  font-weight: bold;
`;

const Description = styled.div`
  margin-top: var(--space-1);
  font-size: var(--font-sm);
  color: var(--color-text-tertiary);
`;

const SelectControlButton = styled.div`
  display: inline-block;
  font-weight: 500;
  margin-top: var(--space-4);
  display: inline-flex;
  height: 36px;
  cursor: pointer;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-sm);
  background-color: var(--color-background-secondary);
  padding: 0 var(--space-4);
  font-size: var(--font-sm);
  color: var(--color-primary);
  &:hover {
    background-color: var(--color-background-hover);
  }
`;

const PlusIcon = styled.span`
  font-family: Arial;
  margin-right: 2px;
  font-size: var(--font-xl);
`;

const EditCon = styled.div`
  margin: 0px -23px;
  padding: 0px 23px;
  overflow-y: auto;
  max-height: ${props => (props.maxHeight ? `${props.maxHeight}px` : '400px')};
`;

export default function BatchEditRecord(props: { appId?: string; worksheetId?: string; [key: string]: unknown }) {
  return <BatchEditRecordForm key={JSON.stringify([props.appId, props.worksheetId])} {...props} />;
}

function BatchEditRecordForm(props) {
  const {
    isCharge,
    appId,
    worksheetId,
    projectId,
    viewId,
    view = { controls: [] },
    recordId,
    selectedRows,
    batchLimit = md.global.SysSettings?.worktableBatchOperateDataLimitCount || 1000,
    allWorksheetIsSelected,
    searchArgs,
    quickFilter,
    navGroupFilters,
    filtersGroup,
    reloadWorksheet = () => {},
    activeControl,
    defaultWorksheetInfo,
    triggerBatchUpdateRecords,
    clearSelect = () => {},
    hideEditRecord = () => {},
    updateRows = () => {},
    onUpdate = () => {},
    getWorksheetSheetViewSummary = () => {},
    onOpen,
    onClose,
  }: { selectedRows: RecordRow[]; [key: string]: any } = props;
  const editConRef = useRef(null);
  const addRef = useRef(null);
  const refCache = useRef({});
  const [loading, error, worksheetInfo] = useApi(
    worksheetApi.getWorksheetInfo,
    {
      appId,
      worksheetId,
      getTemplate: true,
    },
    defaultWorksheetInfo,
  );
  const [isUpdating, setIsUpdating] = useState(false);
  const [selectedControls, setSelectedControls] = useState([]);
  const controlsForSelect = useMemo(() => {
    const formData = replaceControlsTranslateInfo(appId, worksheetId, get(worksheetInfo, 'template.controls', []));
    const result = formData.filter((c: FormControl) => controlBatchCanEdit(c, view));
    return result;
  }, [worksheetInfo, appId, worksheetId, view]);
  const filteredSelectedControls = useMemo(() => {
    return controlsForSelect.filter(control => !find(selectedControls, c => c.control.controlId === control.controlId));
  }, [selectedControls.map(c => c.id).join(','), controlsForSelect]);
  const handleEdit = () => {
    let hasError;
    hasError = some(
      selectedControls
        .filter(c => c.type === 'modify')
        .map(
          c =>
            get(refCache, `current.${c.id}.getSubmitData`).bind(get(refCache, `current.${c.id}`))({
              ignoreAlert: true,
            }).error,
        ),
    );
    const hasAuthRowIds = selectedRows
      .filter((row: RecordRow) => (row.allowedit || row.allowEdit) && !row.sys_lock)
      .slice(0, batchLimit)
      .map(row => row.rowid);

    if (!allWorksheetIsSelected && hasAuthRowIds.length === 0) {
      alert(_l('无权限修改选择的%0', worksheetInfo?.entityName), 2);
      return false;
    }

    if (hasError) {
      alert(_l('请正确填写%0', worksheetInfo?.entityName), 3);
      return false;
    }

    let ownerIsEmpty = false;
    const needUpdateControls = selectedControls
      .map(item => {
        let newItem;

        if (item.type === 'modify') {
          if (item.id === 'ownerid') {
            const ownerValue = get(safeParse(item.value), '0.accountId', '');

            if (!ownerValue) {
              ownerIsEmpty = true;
            }

            newItem = {
              controlId: item.id,
              type: item.control.type,
              value: ownerValue,
            };
            newItem.sourceValue = item.value;
          } else {
            newItem = formatControlToServer(
              {
                ...item.control,
                value: item.value,
              },
              { needFullUpdate: !recordId },
            );
            newItem.sourceValue = item.value;
          }
        } else {
          newItem = {
            editType: item.type,
            controlId: item.id,
            type: item.control.type,
            value: '',
          };
        }

        return newItem;
      })
      .filter(item => item.editType === 'clear' || !checkCellIsEmpty(item.value));

    if (ownerIsEmpty) {
      alert(_l('拥有者不能为空'), 3);
      return undefined;
    }

    if (!needUpdateControls.length) {
      alert(_l('请至少修改一个字段'), 3);
      return undefined;
    }

    setIsUpdating(true);
    if (isFunction(triggerBatchUpdateRecords)) {
      triggerBatchUpdateRecords({ needUpdateControls, onClose });
      return undefined;
    }

    const groupControlId = getGroupControlId(view);
    void handleBatchUpdateRecords({
      appId,
      viewId,
      worksheetId,
      needUpdateControls: needUpdateControls.map(c => omit(c, 'editType', 'sourceValue')),
      selectedRows,
      allWorksheetIsSelected,
      hasAuthRowIds,
      searchArgs,
      quickFilter,
      navGroupFilters,
      filtersGroup,
      reloadWorksheet,
      clearSelect,
      hideEditRecord,
      updateRows,
      getWorksheetSheetViewSummary,
      selectedControls,
      onClose,
      reloadAfterUpdate: !!groupControlId && needUpdateControls.some(control => control.controlId === groupControlId),
      onUpdate: () => {
        // Some callers update their entire selection, so only notify them when that scope succeeded.
        if (allWorksheetIsSelected || hasAuthRowIds.length === selectedRows.length) onUpdate({ needUpdateControls });
      },
      setIsUpdating,
    });
    return undefined;
  };
  useEffect(() => {
    onOpen?.();
  }, [onOpen]);
  useEffect(() => {
    if (activeControl) {
      setSelectedControls(prev => [
        ...prev,
        { id: activeControl.controlId, control: activeControl, type: getEditType(activeControl) },
      ]);
    }
  }, [activeControl]);
  useEffect(() => {
    if (!loading && !error && addRef.current && !activeControl) {
      addRef.current.click();
    }
  }, [loading, error]);
  return (
    <Modal
      visible
      keyboard
      width={680}
      bodyStyle={{ padding: 0, position: 'relative' }}
      okDisabled={loading || !!error || isEmpty(selectedControls) || isUpdating}
      onOk={() => {
        if (!loading && !error) handleEdit();
      }}
      onCancel={onClose}
    >
      <Con>
        <Title>{_l('批量编辑%0', worksheetInfo?.entityName)}</Title>
        <Description>
          {_l('批量编辑可以统一将字段值改为相同内容。一次最多修改前%0条未锁定且有编辑权限的记录。', batchLimit)}
        </Description>
        {loading && <LoadDiv />}
        {error && <div className="textError mTop12" role="alert">{_l('加载字段失败，请关闭后重试')}</div>}
        <EditCon className="mTop12" ref={editConRef} maxHeight={window.innerHeight - 32 * 2 - 86 - 80 - 52}>
          {selectedControls.map(item => (
            <EditControlItem
              isCharge={isCharge}
              appId={appId}
              worksheetId={worksheetId}
              projectId={projectId}
              key={item.control.controlId}
              control={{
                ...item.control,
                ...(view.viewId === worksheetId ? { fieldPermission: '111' } : {}),
                ...(get(item, 'control.options.length') ? { value: undefined } : {}),
                advancedSetting: omit(get(item, 'control.advancedSetting'), 'custom_event'),
              }}
              type={item.type}
              setRef={ref => {
                refCache.current[item.id] = ref;
              }}
              onChange={changes => {
                setSelectedControls(prev =>
                  prev.map(prevItem => (prevItem.id === item.id ? { ...prevItem, ...changes } : prevItem)),
                );
              }}
              onDelete={() => {
                setSelectedControls(prev => prev.filter(prevItem => prevItem.id !== item.id));
              }}
            />
          ))}
        </EditCon>
        {!!filteredSelectedControls.length && (
          <ControlSelect
            isAppendToBody
            doNotCloseMenuWhenAdd
            offset={[0, 4]}
            popupStyle={{ width: 220 }}
            controls={filteredSelectedControls}
            onChange={selected => {
              setSelectedControls(prev => [
                ...prev,
                {
                  id: selected.controlId,
                  control: selected,
                  type: getEditType(selected),
                },
              ]);
              setTimeout(() => {
                editConRef.current.scrollTop = editConRef.current.scrollHeight;
              }, 0);
            }}
          >
            <SelectControlButton ref={addRef}>
              <PlusIcon>+</PlusIcon>
              {_l('选择字段')}
            </SelectControlButton>
          </ControlSelect>
        )}
      </Con>
    </Modal>
  );
}

BatchEditRecord.propTypes = {
  isCharge: PropTypes.bool,
  appId: PropTypes.string,
  worksheetId: PropTypes.string,
  projectId: PropTypes.string,
  viewId: PropTypes.string,
  view: PropTypes.shape({}),
  recordId: PropTypes.string,
  onClose: PropTypes.func,
  activeControl: PropTypes.shape({}),
  selectedControl: PropTypes.shape({}),
  selectedRows: PropTypes.arrayOf(PropTypes.shape({})),
  allWorksheetIsSelected: PropTypes.bool,
  hasAuthRowIds: PropTypes.arrayOf(PropTypes.string),
  searchArgs: PropTypes.shape({}),
  quickFilter: PropTypes.oneOfType([PropTypes.array, PropTypes.object]),
  navGroupFilters: PropTypes.shape({}),
  filtersGroup: PropTypes.shape({}),
  reloadWorksheet: PropTypes.func,
  clearSelect: PropTypes.func,
  hideEditRecord: PropTypes.func,
  updateRows: PropTypes.func,
  getWorksheetSheetViewSummary: PropTypes.func,
  triggerBatchUpdateRecords: PropTypes.func,
  defaultWorksheetInfo: PropTypes.shape({}),
};
