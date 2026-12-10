import copy from 'copy-to-clipboard';
import _, { get } from 'lodash';
import PropTypes from 'prop-types';
import { Icon, Menu, MenuItem } from 'ming-ui';
import { CONTROL_FILTER_WHITELIST } from 'worksheet/common/WorkSheetFilter/enum';
import BaseColumnHead from 'worksheet/components/BaseColumnHead';
import { controlBatchCanEdit } from 'src/utils/control';
import { fieldCanSort, getSortData } from 'src/utils/control';
import { publishFilterControl } from '../../common/WorkSheetFilter/filterControlEvents';
import type { ColumnMenuContext, RelateFilterColumnProps } from '../../common/WorkSheetFilter/filterPanelTypes';

const maxAllowFrozenColumnIndex = 10;

export default function ColumnHead(props: RelateFilterColumnProps) {
  const {
    iseditting,
    isCustomButtonFillRecord,
    disabled,
    isNewRecord,
    className,
    style,
    control,
    columnIndex,
    fixedColumnCount,
    isAsc,
    isLast,
    tableId,
    isRelationRecord,
    selectedRowIds = [],
    sheetHiddenColumnIds = [],
    clearHiddenColumn,
    hideColumn,
    changeSort,
    updateSheetColumnWidths,
    frozen,
    getPopupContainer,
    onShowFullValue,
    handleBatchUpdateRecords,
    isDraft,
    hideFilter,
  } = props;
  const itemType = control.type === 30 ? control.sourceControlType : control.type;
  const filterWhiteKeys = _.flatten(Object.values(CONTROL_FILTER_WHITELIST).map(group => group.keys));
  let canFilter = _.includes(filterWhiteKeys, itemType);

  if ((control.type === 30 && control.strDefault === '10') || hideFilter) {
    canFilter = false;
  }

  const canSort = !disabled && fieldCanSort(itemType);
  const canEdit = controlBatchCanEdit(control);
  const copyableControlName =
    typeof control.controlName === 'string' && control.controlName.trim().length > 0 ? control.controlName : '';
  const maskData =
    !(
      _.get(window, 'shareState.isPublicView') ||
      _.get(window, 'shareState.isPublicPage') ||
      _.get(window, 'shareState.isPublicRecord')
    ) &&
    _.get(control, 'advancedSetting.datamask') === '1' &&
    _.get(control, 'advancedSetting.isdecrypt') === '1';

  return (
    <BaseColumnHead
      disableSort={disabled}
      className={className}
      style={style}
      control={control}
      showDropdown
      isLast={isLast}
      isAsc={isAsc}
      changeSort={changeSort}
      updateSheetColumnWidths={updateSheetColumnWidths}
      getPopupContainer={getPopupContainer}
      isDraft={isDraft}
      onMaskClick={maskData ? onShowFullValue : undefined}
      renderPopup={({ closeMenu }: ColumnMenuContext) => (
        <Menu className="worksheetColumnHeadMenu" style={{ width: 180 }} onClickAway={closeMenu}>
          {canSort &&
            getSortData(itemType, control).map(item => (
              <MenuItem
                key={item.value}
                onClick={() => {
                  changeSort(item.value === 2);
                  closeMenu();
                }}
              >
                <Icon
                  icon={item.value === 1 ? 'descending-order2' : 'ascending-order2'}
                  className="Static Font16"
                />
                {item.text}
              </MenuItem>
            ))}
          {copyableControlName && (
            <MenuItem
              onClick={() => {
                const result: unknown = copy(copyableControlName);
                if (result && typeof (result as Promise<unknown>).catch === 'function') {
                  (result as Promise<unknown>).catch(() => {});
                }
                alert(_l('复制成功'));
                closeMenu();
              }}
            >
              <Icon icon="content-copy" className="Static Font16" />
              {_l('复制字段名称')}
            </MenuItem>
          )}
          {maskData && (
            <MenuItem onClick={onShowFullValue}>
              <Icon icon="eye_off" className="Static Font16" />
              {_l('解码')}
            </MenuItem>
          )}
          {canFilter &&
            !iseditting &&
            !isCustomButtonFillRecord &&
            !isNewRecord &&
            !selectedRowIds.length &&
            !get(window, 'shareState.shareId') &&
            !isRelationRecord && (
              <MenuItem
                onClick={() => {
                  publishFilterControl(tableId, control);
                  closeMenu();
                }}
              >
                <Icon icon="worksheet_filter" className="Static Font16" />
                {_l('筛选')}
              </MenuItem>
            )}
          <MenuItem
            onClick={() => {
              hideColumn(control.controlId);
              closeMenu();
            }}
          >
            <Icon icon="visibility_off" className="Static Font16" />
            {_l('隐藏')}
          </MenuItem>
          {!!sheetHiddenColumnIds.length && (
            <MenuItem
              onClick={() => {
                clearHiddenColumn();
                closeMenu();
              }}
            >
              <Icon icon="eye" className="Static Font16" />
              {_l('显示所有列')}
            </MenuItem>
          )}
          {columnIndex !== undefined &&
            columnIndex <= maxAllowFrozenColumnIndex &&
            fixedColumnCount !== columnIndex + 1 && (
              <MenuItem
                onClick={() => {
                  frozen(columnIndex);
                  closeMenu();
                }}
              >
                <Icon icon="lock" className="Static Font16" />
                {_l('冻结')}
              </MenuItem>
            )}
          {fixedColumnCount !== undefined &&
            columnIndex !== undefined &&
            fixedColumnCount > 1 &&
            columnIndex < fixedColumnCount && (
              <MenuItem
                onClick={() => {
                  frozen(0);
                  closeMenu();
                }}
              >
                <Icon icon="task-new-no-locked" className="Static Font16" />
                {_l('解冻所有列')}
              </MenuItem>
            )}
          {canEdit && selectedRowIds.length && !get(window, 'shareState.shareId') && (
            <MenuItem
              onClick={() => {
                handleBatchUpdateRecords(control);
                closeMenu();
              }}
            >
              <Icon icon="hr_edit" className="Static Font16" />
              {_l('编辑选中记录')}
            </MenuItem>
          )}
        </Menu>
      )}
    />
  );
}

ColumnHead.propTypes = {
  className: PropTypes.string,
  columnIndex: PropTypes.number,
  style: PropTypes.shape({}),
  isAsc: PropTypes.bool,
  isLast: PropTypes.bool,
  control: PropTypes.shape({
    controlId: PropTypes.any,
    sourceControlType: PropTypes.any,
    type: PropTypes.number,
  }),
  fixedColumnCount: PropTypes.number,
  frozen: PropTypes.func,
  hideColumn: PropTypes.func,
  sheetHiddenColumnIds: PropTypes.arrayOf(PropTypes.string),
  clearHiddenColumn: PropTypes.func,
  changeSort: PropTypes.func,
  updateSheetColumnWidths: PropTypes.func,
  handleBatchUpdateRecords: PropTypes.func,
  getPopupContainer: PropTypes.func,
  onShowFullValue: PropTypes.func,
};
