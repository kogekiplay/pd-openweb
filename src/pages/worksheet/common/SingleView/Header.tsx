import { Button } from 'antd';
import cx from 'classnames';
import _, { get, isEmpty } from 'lodash';
import { bool, element, func, shape } from 'prop-types';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import SheetHeader from 'worksheet/common/Sheet/SheetHeader';
import Pagination from 'worksheet/components/Pagination';
import SearchInput from 'worksheet/components/SearchInput';
import { VIEW_DISPLAY_TYPE } from 'worksheet/constants/enum';
import SearchRecord from 'worksheet/views/components/SearchRecord';
import { isPublicLink } from 'src/components/Form/core/utils';
import PublicAppLangDropdown from 'src/components/PublicAppLangDropdown';
import { permitList } from 'src/pages/FormSet/config.js';
import { isOpenPermit } from 'src/pages/FormSet/util.js';
import { browserIsMobile } from 'src/utils/common';
import { renderText as renderCellText } from 'src/utils/control';
import type { FormControl } from 'src/utils/controlTypes';
import { getGroupControlId } from 'src/utils/worksheet';
import type { MouseEvent, ReactNode } from 'react';
import type { RecordRow } from 'src/utils/controlTypes';
import type { SheetSwitchPermitItem } from 'src/utils/worksheetTypes';
import type { WorksheetInfo, WorksheetView } from 'worksheet/types';

const Con = styled.div`
  display: flex;
  padding: 6px 0;
  align-items: center;
  min-width: 0;
  &.mobile {
    padding-top: calc(6px + env(safe-area-inset-top, 0px));
    gap: var(--space-2);
  }
  .sheetHeader {
    padding-right: 0;
    .batchOperateCon,
    .headerLeft,
    .staticsEntry,
    .discussionEntry,
    .addRecordEntry {
      display: none;
    }
  }
  &.hideSearchRecord {
    .worksheetQueryInput {
      display: none;
    }
  }
  &.hideFilter {
    .filterEntry {
      display: none;
    }
  }
  &.hideImport {
    .importEntry {
      display: none;
    }
  }
  &.hideDraft {
    .draftEntry {
      display: none;
    }
  }
  button.addRecord {
    border-color: var(--color-primary-solid);
    background: var(--color-primary-solid);
    color: var(--color-on-primary);
    &:hover,
    &:focus {
      border-color: var(--color-primary-solid-hover);
      background: var(--color-primary-solid-hover);
      color: var(--color-on-primary);
    }
  }
`;

const Flex = styled.div`
  flex: 1;
`;

const EmbedAddRecord = styled.div`
  cursor: pointer;
  i {
    color: var(--color-text-secondary);
  }
  &:hover {
    color: var(--color-primary-text);
    i {
      color: var(--color-primary-text);
    }
  }
`;

const isMobile = browserIsMobile();

interface SingleViewHeaderProps {
  appId?: string | undefined;
  viewId?: string | undefined;
  views?: WorksheetView[] | undefined;
  headerLeft?: ReactNode;
  headerRight?: ReactNode;
  maxCount?: number | undefined;
  forcePageSize?: number | undefined;
  worksheetInfo: WorksheetInfo;
  view: WorksheetView;
  searchData?: { data: RecordRow[]; queryKey: string } | undefined;
  sheetViewData: { count?: number | undefined };
  showAsSheetView?: boolean | undefined;
  sheetFetchParams: { pageIndex: number; pageSize: number };
  sheetSwitchPermit?: SheetSwitchPermitItem[] | undefined;
  fromEmbed?: boolean | undefined;
  isDraft?: boolean | undefined;
  isAddRecord?: boolean | undefined;
  searchRecord?: boolean | undefined;
  allowFilter?: boolean | undefined;
  allowDraft?: boolean | undefined;
  allowImport?: boolean | undefined;
  changePageSize: (size: number) => void;
  changePageIndex: (index: number) => void;
  updateFiltersWithView: (filters: { keyWords: string }) => void;
  updateSearchRecord: (view: WorksheetView, record: RecordRow | null) => void;
  refreshSheet: (view: WorksheetView, options: { isRefreshBtn: boolean }) => void;
  openNewRecord: (argument: { isDraft?: boolean | undefined } | MouseEvent<HTMLElement>) => void;
  onExport?: (() => void) | undefined;
}

export default function Header(props: SingleViewHeaderProps) {
  const { headerLeft, headerRight } = props;
  const {
    maxCount,
    forcePageSize,
    worksheetInfo,
    view,
    searchData,
    sheetViewData,
    showAsSheetView,
    sheetFetchParams,
    sheetSwitchPermit,
    fromEmbed = false,
    isDraft,
    isAddRecord = true,
    searchRecord = true,
    allowFilter = false,
    allowDraft = false,
    allowImport = false,
  } = props;
  const { changePageSize, changePageIndex, updateFiltersWithView, updateSearchRecord, refreshSheet, openNewRecord } =
    props;
  const { count } = sheetViewData;
  const { pageIndex, pageSize } = sheetFetchParams;
  const { entityName, allowAdd } = worksheetInfo;
  const viewType = String(view.viewType);

  const handleSearchData = (): RecordRow[] | void => {
    if (!searchData) return;

    const controls: FormControl[] = _.get(worksheetInfo, 'template.controls') || [];
    const titleField = controls.find((m: FormControl) => m.controlId === searchData.queryKey);
    const searchRecordData = searchData.data.map(l => {
      return {
        ...l,
        [searchData.queryKey]: renderCellText({
          ...titleField,
          value: searchData.queryKey ? l[searchData.queryKey] : undefined,
        }),
      };
    });

    return searchRecordData;
  };

  if (isMobile) {
    return (
      <Con className="SingleViewHeader mobile">
        {headerLeft}
        <Flex />
        {isOpenPermit(permitList.createButtonSwitch, sheetSwitchPermit) && allowAdd && (
          <Icon
            icon="plus"
            className="addRecord Font20 textTertiary"
            onClick={() => {
              const { appId, worksheetId } = worksheetInfo;
              const { viewId } = view;
              window.mobileNavigateTo && window.mobileNavigateTo(`/mobile/addRecord/${appId}/${worksheetId}/${viewId}`);
            }}
          />
        )}
        {window.shareState.isPublicView && (
          <PublicAppLangDropdown className="mRight6" appId={worksheetInfo.appId} projectId={worksheetInfo.projectId} />
        )}
        {headerRight}
      </Con>
    );
  }

  return (
    <Con
      className={cx('SingleViewHeader', {
        Border0: !_.isEmpty(view.fastFilters),
        hideSearchRecord: !searchRecord,
        hideFilter: window.shareState.shareId ? true : !allowFilter,
        hideImport: window.shareState.shareId ? true : !allowImport,
        hideDraft: window.shareState.shareId ? true : !allowDraft,
      })}
    >
      {isOpenPermit(permitList.createButtonSwitch, sheetSwitchPermit) &&
        isAddRecord &&
        allowAdd &&
        fromEmbed &&
        !_.isEmpty(view) &&
        !isPublicLink() && (
          <EmbedAddRecord className="addRecord flexCenter Block" onClick={() => openNewRecord({ isDraft })}>
            <Icon icon="plus" className="Font14 mRight2" />
            <span className="Bold Font14">{_.get(worksheetInfo, 'advancedSetting.btnname') || entityName}</span>
          </EmbedAddRecord>
        )}
      {headerLeft}

      <Flex />

      {window.shareState.isPublicView && (
        <PublicAppLangDropdown className="mRight10" appId={worksheetInfo.appId} projectId={worksheetInfo.projectId} />
      )}

      {/** 其他头部操作走SheetHeader，搜索保存不变 */}
      {searchRecord &&
        ([VIEW_DISPLAY_TYPE.structure, VIEW_DISPLAY_TYPE.gunter, VIEW_DISPLAY_TYPE.map].includes(viewType) &&
        get(view, 'advancedSetting.hierarchyViewType') !== '3' &&
        !showAsSheetView ? (
          <SearchRecord
            queryKey={searchData!.queryKey}
            data={handleSearchData()}
            onSearch={(record: RecordRow) => {
              updateSearchRecord(view, record);
            }}
            onClose={() => {
              updateSearchRecord(view, null);
            }}
          >
            <Tooltip placement="bottom" title={_l('查找')}>
              <Icon icon="search" className="textTertiary Font22 pointer hoverColorPrimary mTop2" />
            </Tooltip>
          </SearchRecord>
        ) : (
          <SearchInput
            className="queryInput"
            onOk={(value?: string) => {
              updateFiltersWithView({ keyWords: (value || '').trim() });
            }}
            onClear={() => {
              updateFiltersWithView({ keyWords: '' });
            }}
          />
        ))}
      {!isEmpty(worksheetInfo) && !fromEmbed && <SheetHeader isSingleView={true} {...props} />}

      <Tooltip placement="bottom" title={_l('刷新')}>
        <Icon
          icon="task-later"
          className="textTertiary Font20 pointer mLeft2 mRight2"
          onClick={() => {
            refreshSheet(view, { isRefreshBtn: true });
          }}
        />
      </Tooltip>
      {(showAsSheetView || viewType === VIEW_DISPLAY_TYPE.sheet) && (
        <Pagination
          allowChangePageSize={!forcePageSize}
          onlyShowCount={!showAsSheetView && getGroupControlId(view)}
          className="pagination"
          pageIndex={pageIndex}
          pageSize={forcePageSize || pageSize}
          allCount={count}
          maxCount={maxCount}
          changePageSize={changePageSize}
          changePageIndex={changePageIndex}
          onPrev={() => {
            changePageIndex(pageIndex - 1);
          }}
          onNext={() => {
            changePageIndex(pageIndex + 1);
          }}
        />
      )}
      {isOpenPermit(permitList.createButtonSwitch, sheetSwitchPermit) && isAddRecord && allowAdd && !fromEmbed && (
        <Button
          type="primary"
          shape="round"
          className="mLeft15 addRecord"
          icon={<Icon icon="plus" className="mRight2" />}
          onClick={openNewRecord}
        >
          {_.get(worksheetInfo, 'advancedSetting.btnname') || entityName}
        </Button>
      )}
      {headerRight}
    </Con>
  );
}

Header.propTypes = {
  headerLeft: element,
  headerRight: element,
  sheetViewData: shape({}),
  showAsSheetView: bool,
  sheetFetchParams: shape({}),
  changePageSize: func,
  changePageIndex: func,
  updateFiltersWithView: func,
  updateSearchRecord: func,
  refreshSheet: func,
  openNewRecord: func,
};
