import React, { useCallback, useEffect, useRef, useState } from 'react';
import { connect } from 'react-redux';
import { bindActionCreators } from 'redux';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon, LoadDiv, ScrollView } from 'ming-ui';
import DragMask from 'worksheet/common/DragMask';
import RecordInfoWrapper from 'src/pages/worksheet/common/recordInfo/RecordInfoWrapper';
import * as baseAction from 'src/pages/worksheet/redux/actions';
import * as detailActions from 'src/pages/worksheet/redux/actions/detailView';
import type { RootState } from 'src/redux/types';
import { getAdvanceSetting } from 'src/utils/control';
import type { FormControl, RecordRow } from 'src/utils/controlTypes';
import { getCardWidth } from 'src/utils/worksheet';
import ViewEmpty from '../components/ViewEmpty';
import DetailItem from './DetaiIItem';
import './index.less';

const LeftListWrapper = styled.div(
  ({ width }) => `
  display: flex;
  flex-direction: column;
  transition: width 0.2s;
  position: relative;
  z-index: 3;
  border-right: 1px solid var(--color-border-primary);
  width: ${width}px;
  box-sizing: content-box;

  .searchBar {
    width: ${width}px;
    padding: 0 var(--space-3);
    height: 51px;
    .icon {
      line-height: 51px;
      font-size: var(--font-2xl);
      color: var(--color-text-disabled);
      &.icon-close {
        cursor: pointer;
      }
      &.icon-search{
        &:hover{
          color:var(--color-text-disabled);
        }
      }
      &:hover{
        color: var(--color-primary);
      }
    }
    input {
      width: 100%;
      height: 51px;
      border: none;
      padding-left: 6px;
      font-size: var(--font-sm);
    }
    .expandIcon{
      height: 51px;
    }
  }
  `,
);

const Drag = styled.div(
  ({ left }) => `
  position: absolute;
  z-index: 2;
  left: ${left}px;
  width: 10px;
  height: 100%;
  cursor: ew-resize;
  border-left: 1px solid var(--color-border-secondary);
  &:hover{
    border-left: 1px solid var(--color-primary);
  }
`,
);

let preViewId = '';

function DetailView(props: Record<string, unknown>) {
  const {
    viewId,
    appId,
    worksheetId,
    views,
    fetchRows,
    detailView,
    sheetSwitchPermit,
    worksheetInfo,
    filters,
    updateRow,
    deleteRow,
    isCharge,
    quickFilter,
    clearData,
    controls,
    updateWorksheetSomeControls,
  } = props as { controls: FormControl[]; [key: string]: any };
  const {
    detailViewRows = [],
    detailViewLoading,
    keepDetailRecordWhileLoading,
    detailPageIndex,
    detailKeyWords,
    noMoreRows,
  }: {
    detailViewRows?: RecordRow[];
    detailViewLoading?: boolean;
    keepDetailRecordWhileLoading?: boolean;
    detailPageIndex: number;
    detailKeyWords?: string;
    noMoreRows?: boolean;
  } = detailView;
  const currentView = views.find((o: { viewId: string }) => o.viewId === viewId) || {};
  const coverCid = currentView.coverCid || _.get(worksheetInfo, ['advancedSetting', 'coverid']);
  const { showtoolbar, showtitle } = getAdvanceSetting(currentView);
  const inputRef = useRef<HTMLInputElement>(null);
  const cardWidth = getCardWidth(currentView);

  const [currentRecord, setCurrentRecord] = useState<RecordRow>({});
  const [isOpenGroup, setIsOpenGroup] = useState(true);
  const [dragMaskVisible, setDragMaskVisible] = useState(false);
  const [groupFilterWidth, setGroupFilterWidth] = useState(
    isOpenGroup ? cardWidth || window.localStorage.getItem(`detailGroupWidth_${viewId}`) || (coverCid ? 335 : 240) : 32,
  );
  const [flag, setFlag] = useState(+new Date());
  const isLoadingFirstPage = detailViewLoading && detailPageIndex === 1;
  const isLoading = (isLoadingFirstPage && !keepDetailRecordWhileLoading) || worksheetInfo.isRequestingRelationControls;

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  });

  useEffect(() => {
    return () => {
      clearData();
    };
  }, []);

  useEffect(() => {
    setGroupFilterWidth(
      isOpenGroup
        ? cardWidth || window.localStorage.getItem(`detailGroupWidth_${viewId}`) || (coverCid ? 335 : 240)
        : 32,
    );
  }, [viewId, cardWidth]);

  useEffect(() => {
    if (preViewId !== currentView.viewId) {
      if (inputRef.current) {
        inputRef.current.value = '';
      }

      fetchRows(1, '');
    } else {
      setTimeout(() => {
        fetchRows(1, detailKeyWords);
      }, 200);
    }
  }, [currentView.viewId, currentView.moreSort, currentView.sortCid, currentView.sortType]);

  useEffect(() => {
    if (
      currentRecord.rowid &&
      !!detailViewRows.filter(item => item.rowid === currentRecord.rowid).length &&
      currentView.childType !== 1 &&
      preViewId === viewId
    ) {
      return;
    }

    setCurrentRecord(detailViewRows[0] || {});
    preViewId = viewId;
  }, [detailViewRows]);

  const onScrollEnd = () => {
    if (!noMoreRows && !detailViewLoading) {
      fetchRows(detailPageIndex + 1, detailKeyWords);
    }
  };

  const changeGroupStatus = (isOpen: boolean) => {
    setIsOpenGroup(isOpen);
    setGroupFilterWidth(
      isOpen ? cardWidth || window.localStorage.getItem(`detailGroupWidth_${viewId}`) || (coverCid ? 335 : 240) : 32,
    );
  };

  const onSearch = useCallback(
    _.debounce(value => {
      fetchRows(1, value);
    }, 500),
    [],
  );

  const handleKeyDown = (e: KeyboardEvent) => {
    const editingElements = document.querySelectorAll<HTMLElement>('.editingBar');
    const isEditing = !![...editingElements].filter(el => (el as HTMLElement).style.overflow === '').length;

    if (!!detailViewRows.length && _.get(e, 'target.parentNode.id') === 'detailNavList') {
      const currentIndex = _.findIndex(detailViewRows, item => item.rowid === currentRecord.rowid);

      if (e.keyCode === 38) {
        if (isEditing) {
          return;
        }

        currentIndex > 0 && setCurrentRecord(detailViewRows[currentIndex - 1]!);
      } else if (e.keyCode === 40) {
        if (isEditing) {
          return;
        }

        currentIndex < detailViewRows.length - 1 && setCurrentRecord(detailViewRows[currentIndex + 1]!);
      }
    }
  };

  const renderLeftList = () => {
    const getEmptyStatus = () => {
      if (detailKeyWords || filters.keyWords) return 'search';
      if (!_.isEmpty(filters.filterControls) || !_.isEmpty(currentView.filters) || !_.isEmpty(quickFilter))
        return 'filter';
      return 'empty';
    };

    if (!isOpenGroup) {
      return (
        <span
          className="pLeft8 InlineBlock w100 pRight8 WordBreak textTertiary TxtCenter Bold h100 Hand"
          onClick={() => changeGroupStatus(!isOpenGroup)}
        ></span>
      );
    }

    return detailViewLoading && detailPageIndex === 1 ? (
      <LoadDiv className="mTop10" />
    ) : !detailViewRows.length ? (
      getEmptyStatus() !== 'empty' ? (
        <div className="mTop36 textTertiary TxtCenter">
          {getEmptyStatus() === 'search' ? _l('没有搜索结果') : _l('没有符合条件的记录')}
        </div>
      ) : (
        <div className="empty">{_l('暂未添加记录')}</div>
      )
    ) : (
      <ScrollView id="detailNavList" className="flex" onScrollEnd={onScrollEnd}>
        {detailViewRows.map((item, index) => {
          return (
            <DetailItem
              key={index}
              {...(props as unknown as React.ComponentProps<typeof DetailItem>)}
              itemData={item}
              currentRecordId={currentRecord.rowid}
              onClick={() => {
                const editingElements = document.getElementsByClassName('editingBar');
                const isEditing =
                  !![...editingElements].filter(el => (el as HTMLElement).style.overflow === '').length || window.cellTextIsBlurring;

                if (isEditing) {
                  alert(_l('请先保存或取消当前更改'), 3);
                  return;
                }

                setCurrentRecord(item);
              }}
              onUpdateFn={(_updated, item) => {
                updateRow(item);
                if (item.rowid === currentRecord.rowid) {
                  setFlag(+new Date());
                }
              }}
            />
          );
        })}
      </ScrollView>
    );
  };

  return (
    <div className="detailViewWrapper">
      {dragMaskVisible && (
        <DragMask
          value={groupFilterWidth}
          min={200}
          max={420}
          onChange={(value: number) => {
            setDragMaskVisible(false);
            setGroupFilterWidth(value);
            safeLocalStorageSetItem(`detailGroupWidth_${viewId}`, value);
          }}
        />
      )}

      {currentView.childType === 2 && (
        <div className="leftList">
          <LeftListWrapper width={groupFilterWidth}>
            <div
              className={cx('searchBar flexRow', {
                pAll0: !isOpenGroup,
                TxtCenter: !isOpenGroup,
              })}
            >
              {isOpenGroup && (
                <React.Fragment>
                  <Icon icon="search" />
                  <input
                    name="viewsDetailView"
                    autoComplete="off"
                    type="text"
                    placeholder={_l('搜索')}
                    ref={inputRef}
                    className={cx('flex', { placeholderColor: !detailKeyWords })}
                    onChange={e => onSearch(e.target.value)}
                  />
                </React.Fragment>
              )}
              {detailKeyWords && (
                <Icon
                  icon="cancel"
                  className="Hand"
                  onClick={() => {
                    fetchRows(1, '');
                    inputRef.current!.value = '';
                  }}
                />
              )}
              {!detailKeyWords && (
                <Icon
                  icon={!isOpenGroup ? 'next-02' : 'back-02'}
                  className={cx('Font12 Hand expandIcon', {
                    pLeft9: !isOpenGroup,
                  })}
                  onClick={() => changeGroupStatus(!isOpenGroup)}
                />
              )}
            </div>
            {renderLeftList()}
          </LeftListWrapper>
          <Drag className="detailNavDrag" left={groupFilterWidth} onMouseDown={() => setDragMaskVisible(true)} />
        </div>
      )}
      <div
        className={cx('rightRecord', {
          isSingle: currentView.childType === 1,
          hideToolbar: showtoolbar === '0',
          hideFormHeader: showtitle === '0',
        })}
        style={{ width: `calc(100% - ${groupFilterWidth}px)` }}
      >
        {isLoading && <LoadDiv className="mTop10" />}

        {!isLoading && !detailViewRows.length && currentView.childType === 1 && (
          <ViewEmpty filters={filters} viewFilter={currentView.filters || []} />
        )}

        {!isLoading &&
          currentRecord.rowid &&
          !!detailViewRows.filter(item => item.rowid === currentRecord.rowid).length && (
            <RecordInfoWrapper
              enablePayment={worksheetInfo.enablePayment}
              notDialog
              allowAiAction={false}
              flag={flag}
              controls={controls}
              handleSwitchRecord={(newRecord: RecordRow) => setCurrentRecord(newRecord)}
              sheetSwitchPermit={sheetSwitchPermit} // 表单权限
              allowAdd={worksheetInfo.allowAdd}
              projectId={worksheetInfo.projectId}
              currentSheetRows={detailViewRows}
              showPrevNext={currentView.childType === 2}
              appId={appId}
              viewId={viewId}
              from={1}
              view={currentView}
              recordId={currentRecord.rowid}
              worksheetId={worksheetId}
              rules={worksheetInfo.rules}
              isWorksheetQuery={worksheetInfo.isWorksheetQuery}
              updateSuccess={(_ids: unknown, _updated: unknown, data: RecordRow) => updateRow(data)}
              onDeleteSuccess={() => deleteRow(currentRecord.rowid)}
              handleAddSheetRow={(data: RecordRow) => {
                updateRow(data);
                setCurrentRecord(data);
              }}
              hideRows={(recordIds: string[]) => {
                setTimeout(() => {
                  recordIds.forEach(deleteRow);
                }, 100);
              }}
              isCharge={isCharge}
              updateWorksheetControls={updateWorksheetSomeControls}
              customBtnTriggerCb={({ continueAdd }: { continueAdd?: boolean | undefined } = {}) => {
                setTimeout(() => {
                  // 自定义按钮的创建弹窗挂在记录详情下，继续创建时刷新列表不能卸载详情。
                  fetchRows(1, detailKeyWords, { keepDetails: continueAdd });
                }, 100);
              }}
            />
          )}
      </div>
    </div>
  );
}

export default connect(
  (state: RootState) =>
    _.pick(state.sheet, [
      'detailView',
      'worksheetInfo',
      'filters',
      'controls',
      'sheetSwitchPermit',
      'sheetButtons',
      'navGroupFilters',
      'updateRow',
      'deleteRow',
      'views',
      'quickFilter',
    ]),
  dispatch => bindActionCreators({ ...detailActions, ...baseAction }, dispatch),
)(DetailView);
