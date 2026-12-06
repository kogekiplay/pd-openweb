import React, { useEffect, useRef, useState } from 'react';
import Trigger from '@rc-component/trigger';
import _ from 'lodash';
import { Icon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import type { SortableDragHandle } from 'ming-ui/components/SortableList';
import sheetAjax from 'src/api/worksheet';
import { printQrBarCode } from 'worksheet/common/PrintQrBarCode';
import { formatValuesOfCondition, redefineComplexControl } from 'worksheet/common/WorkSheetFilter/util';
import type { CloudPrintField } from 'src/components/DynamicRender';
import { selectRecords } from 'src/components/SelectRecords';
import { filterData } from 'src/pages/FormSet/components/columnRules/config.js';
import { PRINT_TYPE, PRINT_TYPE_STYLE } from 'src/pages/Print/core/config';
import ShowBtnFilterDialog from 'src/pages/worksheet/common/CreateCustomBtn/components/ShowBtnFilterDialog.jsx';
import { getPrintCardInfoOfTemplate } from 'src/pages/worksheet/common/PrintQrBarCode/enum';
import type { FilterWireItem } from 'src/pages/worksheet/common/WorkSheetFilter/filterModelTypes';
import type { WorksheetInfo, WorksheetView } from 'src/pages/worksheet/types';
import type { FormControl } from 'src/utils/controlTypes';
import { sendCloudPrint } from 'src/utils/record';
import MoreOption from '../../components/MoreOption';
import type { MoreOptionPatch } from '../../components/MoreOption';
import RangeDrop from '../../components/RangeDrop';
import type { PrintRangeData } from '../../components/RangeDrop';
import { PrintCountLimitModal } from './components/PrintCountSetting';

export type PrintCloudParameter = CloudPrintField;
type WirePrint = HapApi.MD.Entity.Worksheet.PrintListModel;
export type PrintItemData = Omit<Partial<WirePrint>, 'views' | 'filters' | 'cloudExtraParams'> &
  Omit<PrintRangeData, 'views'> & {
    type: number;
    views?: Array<WorksheetView & { viewName?: string | undefined }> | undefined;
    filters?: FilterWireItem[] | null | undefined;
    cloudExtraParams?: PrintCloudParameter[] | undefined;
  };
export interface PrintDialogPatch {
  templateId?: string | undefined;
  type?: 'edit' | 'preview';
  showEditPrint?: boolean;
  showCloudPrint?: boolean;
  showPrintTemDialog?: boolean;
  showCreatePrintTemp?: boolean;
  name?: string | undefined;
  fileTypeNum?: number;
  isDefault?: boolean;
  fileType?: 'Excel' | 'Word';
  previewRowId?: string | undefined;
}
export interface PrintSortableItemProps {
  item: PrintItemData;
  printLimit?: number | null | undefined;
  printLimitCount?: number | undefined;
  onPrintLimitChange?:
    ((id: PrintItemData['id'], value: number | null, previousCount?: number) => Promise<unknown> | void) | undefined;
  onPrintCountUpgrade?: (() => void) | undefined;
  printCountFeatureDisabled?: boolean | undefined;
  worksheetInfo?: WorksheetInfo | undefined;
  worksheetControls?: FormControl[] | undefined;
  updatePrint: (id: PrintItemData['id'], patch: Partial<PrintItemData>) => void;
  changeState: (patch: PrintDialogPatch) => void;
  loadPrint: (query: Pick<WorksheetInfo, 'worksheetId'>) => void;
  DragHandle: SortableDragHandle;
}
interface PrintFilterChange {
  filters?: FilterWireItem[] | null | undefined;
  isShowBtnFilterDialog: boolean;
  isOk?: boolean;
}

export default function PrintSortableItem(props: PrintSortableItemProps) {
  const {
    item,
    printLimit,
    printLimitCount,
    onPrintLimitChange,
    onPrintCountUpgrade,
    printCountFeatureDisabled,
    worksheetInfo = {},
    worksheetControls = [],
    updatePrint,
    changeState,
    loadPrint,
    DragHandle,
  } = props;
  const { views = [], worksheetId } = worksheetInfo;
  const printInfo = getPrintCardInfoOfTemplate(item);
  const isCustom = [PRINT_TYPE.WORD_PRINT, PRINT_TYPE.EXCEL_PRINT].includes(item.type);
  const isCloudPrint = item.type === PRINT_TYPE.CLOUD_PRINT;
  const inputRef = useRef<HTMLInputElement>(null);

  const [inputName, setInputName] = useState(item.name);
  const [isRename, setIsRename] = useState<boolean | undefined>(false);
  const [showMoreOption, setShowMoreOption] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [showDropOption, setShowDropOption] = useState(false);
  const [isChangeDrop, setIsChangeDrop] = useState(false);
  const [showPrintCountLimitModal, setShowPrintCountLimitModal] = useState(false);

  useEffect(() => {
    isRename && inputRef.current && inputRef.current.focus();
  }, [isRename]);

  const onPreview = (isEdit = false, options?: Pick<PrintDialogPatch, 'previewRowId'>) => {
    if ($('.printTemplatesList-tr .name input')[0] && isEdit) return;

    !isEdit && setIsRename(false);

    if (isEdit) {
      changeState({
        templateId: '',
        type: 'edit',
        showEditPrint: false,
        showCloudPrint: false,
        showPrintTemDialog: false,
        showCreatePrintTemp: false,
      });
    }

    if (_.includes([PRINT_TYPE.QR_CODE_PRINT, PRINT_TYPE.BAR_CODE_PRINT], item.type)) {
      printQrBarCode({
        isCharge: isEdit,
        mode: isEdit ? 'editTemplate' : 'preview',
        id: item.id,
        printType: item.printType,
        projectId: worksheetInfo.projectId,
        worksheetId,
        controls: _.get(worksheetInfo, 'template.controls'),
        onClose: () => {
          isEdit && loadPrint({ worksheetId });
        },
      });
    } else {
      let params: PrintDialogPatch = {};

      if (isCloudPrint && !isEdit) {
        // 处理测试云打印
        sendCloudPrint({
          id: item.id,
          projectId: worksheetInfo.projectId,
          appId: worksheetInfo.appId,
          worksheetId,
          rowIds: [options!.previewRowId],
        });
        return;
      } else if (!isEdit) {
        params = { name: item.name, fileTypeNum: item.type, isDefault: item.type === PRINT_TYPE.SYS_PRINT };
      } else if (isCustom) {
        params = { fileType: item.type === 5 ? 'Excel' : 'Word' };
      } else if (isCloudPrint) {
        params = {};
      } else {
        params = { isDefault: item.type === PRINT_TYPE.SYS_PRINT };
      }

      changeState({
        templateId: item.id,
        type: isEdit ? 'edit' : 'preview',
        [isEdit && isCustom ? 'showEditPrint' : isCloudPrint ? 'showCloudPrint' : 'showPrintTemDialog']: true,
        ...params,
        ...options,
      });
    }
  };

  const getViewText = () => {
    let viewText = '';

    if (item.range === 1) {
      viewText = _l('所有记录');
    } else if (item.views!.length <= 0) {
      viewText = _l('未指定视图');
    } else if (item.range === 3 && item.views!.length > 0) {
      viewText = item.views!.map(item => item.name || item.viewName).join('、');
    }

    return viewText;
  };

  const getFiltersLength = () => {
    const filters = filterData(
      worksheetControls.filter(item => {
        return item.viewDisplay || !('viewDisplay' in item);
      }) || [],
      item.filters || [],
    );
    const filtersLength = _.flatMap(filters, l => l.groupFilters).length;

    return filtersLength === 0 ? '' : `(${filtersLength})`;
  };

  const editPrintName = (e: React.FocusEvent<HTMLInputElement, Element>) => {
    e.stopPropagation();
    if (_.isEqual(inputName, item.name)) {
      setIsRename(false);
      return;
    }

    if (!_.trim(inputName)) {
      alert(_l('请输入模板名称'), 3);
      inputRef.current!.focus();
      return;
    }

    sheetAjax
      .editPrintName({
        id: item.id,
        name: inputName,
      })
      .then(
        res => {
          if (res) {
            let cloudExtraParams: PrintCloudParameter[] | undefined;

            if (item.type === PRINT_TYPE.CLOUD_PRINT) {
              cloudExtraParams = _.cloneDeep(item.cloudExtraParams);
              const nameParameter = cloudExtraParams?.find(parameter => parameter.fieldKey === 'name');
              if (nameParameter) nameParameter.value = inputName;
            }

            setIsRename(false);
            updatePrint(item.id, { name: inputName, cloudExtraParams });
          } else {
            alert(_l('修改失败'), 2);
          }
        },
        () => alert(_l('修改失败'), 2),
      );
  };

  const editPrintFilters = ({ filters, isShowBtnFilterDialog, isOk }: PrintFilterChange) => {
    setShowFilters(isShowBtnFilterDialog);

    if (isOk) {
      const isEmptyFilter =
        filterData(
          worksheetControls.filter(item => {
            return item.viewDisplay || !('viewDisplay' in item);
          }) || [],
          filters || [],
        ).length === 0;
      const _filters = isEmptyFilter ? [] : filters || [];

      sheetAjax.editPrintFilter({ id: item.id, filters: _filters.map(formatValuesOfCondition) }).then(
        res => {
          if (!res) {
            alert(_l('修改失败'), 2);
          } else {
            loadPrint({ worksheetId });
          }
        },
        () => alert(_l('修改失败'), 2),
      );
    }
  };

  const deletePrint = () => {
    sheetAjax.deletePrint({ id: item.id }).then(
      res => {
        res && loadPrint({ worksheetId });
      },
      () => alert(_l('删除失败'), 2),
    );
  };

  const editPrintRange = (showDropOption: boolean) => {
    setShowDropOption(showDropOption);

    if (isChangeDrop) {
      const onSaveFailure = () => {
        alert(_l('修改失败'), 2);
        loadPrint({ worksheetId });
      };
      sheetAjax
        .editPrintRange({
          id: item.id,
          range: item.range,
          viewsIds: item.views!.map(o => o.viewId),
          worksheetId,
        })
        .then(res => {
          if (!res) onSaveFailure();
        }, onSaveFailure);
    }
  };

  const onRename = ({ isRename, showMoreOption }: MoreOptionPatch) => {
    if (isRename) {
      setInputName(item.name);
      $(inputRef).focus();
    }

    setIsRename(isRename);
    setShowMoreOption(showMoreOption);
  };

  const onClickPreview = () => {
    selectRecords({
      canSelectAll: false,
      pageSize: 25,
      multiple: false,
      singleConfirm: true,
      onText: _l('开始预览'),
      allowNewRecord: true,
      allowAdd: true,
      worksheetId,
      onOk: (selectedRecords: Array<{ rowid?: string | undefined }>) => {
        const rowId = _.get(selectedRecords, '[0].rowid');
        onPreview(false, { previewRowId: rowId });
      },
    });
  };

  //复制打印模板
  const onCopy = (id: PrintItemData['id']) => {
    sheetAjax.copyPrint({ id }).then(
      res => {
        if (res) {
          alert({
            msg: _l('复制成功'),
            onClose: () => {
              loadPrint({ worksheetId });
            },
          });
        } else {
          alert(_l('复制失败'), 2);
        }
      },
      () => alert(_l('复制失败'), 2),
    );
  };

  const renderMoreOption = () => {
    return (
      <Trigger
        popupVisible={showMoreOption}
        action={['click']}
        popupAlign={{
          points: ['tr', 'br'],
          offset: [0, 10],
          overflow: { adjustX: true, adjustY: true },
        }}
        getPopupContainer={() => document.body}
        onPopupVisibleChange={value => setShowMoreOption(value)}
        popup={
          <MoreOption
            isRename={isRename}
            templateId={item.id}
            showMoreOption={showMoreOption}
            onClickAwayExceptions={[]}
            onClickAway={() => setShowMoreOption(false)}
            setFn={onRename}
            deleteFn={deletePrint}
            showCopy={true}
            onCopy={() => onCopy(item.id)}
          />
        }
      >
        <Icon
          icon="more_horiz"
          className="moreActive Hand Font18 textTertiary hoverColorPrimary"
          onClick={e => {
            e.stopPropagation();
            setIsRename(false);
            setShowMoreOption(true);
          }}
        />
      </Trigger>
    );
  };

  const renderDropOption = () => {
    return (
      <Trigger
        popupVisible={showDropOption}
        action={['click']}
        popupAlign={{
          points: ['tl', 'bl'],
          overflow: { adjustX: true, adjustY: true },
        }}
        getPopupContainer={() => document.body}
        onPopupVisibleChange={editPrintRange}
        popup={
          <RangeDrop
            className="printRangeDrop"
            printData={item}
            views={views}
            onClose={() => setShowDropOption(false)}
            setData={data => {
              updatePrint(data.printData.id, { ...data.printData });
              setIsChangeDrop(true);
            }}
          />
        }
      >
        <span
          className="Hand Bold"
          onClick={() => {
            setIsRename(false);
            setShowDropOption(true);
          }}
        >
          {_l('使用范围')}
        </span>
      </Trigger>
    );
  };

  const renderFilter = () => {
    return (
      <React.Fragment>
        <span
          className="Hand Bold"
          onClick={() => {
            setIsRename(false);
            setShowFilters(true);
          }}
        >
          {_l('筛选条件')}
          {getFiltersLength()}
        </span>
        {showFilters && (
          <ShowBtnFilterDialog
            title={_l('筛选条件')}
            description={_l('设置筛选条件，当满足条件时才显示打印模板。未设置条件始终显示')}
            sheetSwitchPermit={worksheetInfo.switches}
            projectId={worksheetInfo.projectId}
            appId={worksheetInfo.appId}
            columns={worksheetControls
              .filter(item => {
                return item.viewDisplay || !('viewDisplay' in item);
              })
              .map(control => redefineComplexControl(control))}
            filters={item.filters}
            isShowBtnFilterDialog={showFilters}
            setValue={editPrintFilters}
          />
        )}
      </React.Fragment>
    );
  };

  return (
    <React.Fragment>
      <div className="printTemplatesList-tr" onClick={() => onPreview(true)}>
        <DragHandle>
          <Icon className="Font15 Hand textTertiary hoverColorPrimary dragIcon mRight10" icon="drag" />
        </DragHandle>
        <div className="name flex mRight20 valignWrapper overflowHidden">
          <Icon
            icon={PRINT_TYPE_STYLE[item.type] ? PRINT_TYPE_STYLE[item.type]!.icon : printInfo.icon}
            className={`iconTitle mRight8 ${
              [PRINT_TYPE.WORD_PRINT, PRINT_TYPE.EXCEL_PRINT].includes(item.type) || printInfo.icon !== 'doc'
                ? 'Font24'
                : 'Font22'
            } ${isCloudPrint ? 'textTertiary' : ''}`}
          />
          <div className="flex overflow_ellipsis">
            {isRename ? (
              <input
                name="printPrintSortableItem"
                autoComplete="off"
                type="text"
                className="Font13 renameInput"
                ref={inputRef}
                value={inputName}
                onChange={e => {
                  e.stopPropagation();
                  setInputName(e.target.value);
                }}
                onBlur={editPrintName}
              />
            ) : (
              <Tooltip title={item.name}>
                <span className="overflow_ellipsis printName Font13">{item.name}</span>
              </Tooltip>
            )}
            {[PRINT_TYPE.QR_CODE_PRINT, PRINT_TYPE.BAR_CODE_PRINT].includes(item.type) && (
              <div className="printSize">{printInfo.text}</div>
            )}
          </div>
        </div>
        <div className="views flex mRight20">
          <span className="viewText printName WordBreak">{getViewText()}</span>
        </div>
        <div className="w120px TxtCenter" onClick={event => event.stopPropagation()}>
          <span
            className="Hand colorPrimary"
            onClick={() => {
              if (printCountFeatureDisabled) {
                onPrintCountUpgrade?.();
                return;
              }

              setShowPrintCountLimitModal(true);
            }}
          >
            {printLimit === undefined || printLimit === null ? _l('无限制') : _l('%0次', printLimit)}
          </span>
        </div>
        <div className="activeCon mRight8 w180px flexRow " onClick={e => e.stopPropagation()}>
          {renderDropOption()}
          {renderFilter()}
          <span className="Hand Bold" onClick={() => onPreview(true)}>
            {_l('编辑')}
          </span>
          <span className="Hand Bold" onClick={onClickPreview}>
            {isCloudPrint ? _l('测试') : _l('预览')}
          </span>
        </div>
        <div className="more w80px TxtCenter">{renderMoreOption()}</div>
      </div>
      {showPrintCountLimitModal && (
        <PrintCountLimitModal
          value={printLimit}
          defaultValue={printLimitCount}
          onCancel={() => setShowPrintCountLimitModal(false)}
          onSave={(value, previousCount) => onPrintLimitChange?.(item.id, value, previousCount)}
        />
      )}
    </React.Fragment>
  );
}
