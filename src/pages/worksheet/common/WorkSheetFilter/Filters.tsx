import { forwardRef, Fragment, useEffect, useImperativeHandle, useRef, useState } from 'react';
import type { ForwardedRef } from 'react';
import _, { get, includes } from 'lodash';
import { Dropdown, Skeleton } from 'ming-ui';
import { permitList } from 'src/pages/FormSet/config.js';
import { isOpenPermit } from 'src/pages/FormSet/util.js';
import { WORKFLOW_SYSTEM_CONTROL } from 'src/pages/widgetConfig/config/widget';
import { filterOnlyShowField } from 'src/pages/widgetConfig/util';
import type { FormControl } from 'src/utils/controlTypes';
import styled from 'src/utils/typedStyled';
import Empty from './components/Empty';
import FilterDetail from './components/FilterDetail';
import SavedFilters from './components/SavedFilters';
import { CONTROL_FILTER_WHITELIST } from './enum';
import type { EditingFilter } from './filterModelTypes';
import { editingGroups } from './filterPanelBoundary';
import type { FilterPanelCache, FiltersHandle, FiltersPanelProps } from './filterPanelTypes';
import { formatForSave } from './model';
import { filterUnavailableConditions, getDefaultCondition, redefineComplexControl } from './util';

const Con = styled.div`
  width: 480px;
  border-radius: var(--radius-sm);
  background: var(--color-background-card);
  box-shadow: var(--shadow-lg);
  padding: var(--space-4) 0 0;
  .queryTypeSelectWrapper {
    margin-top: var(--space-3);
    display: flex;
    align-items: center;
    padding: 0 25px;
    .label {
      font-size: var(--font-sm);
      color: var(--color-text-tertiary);
    }
    .Dropdown {
      margin-top: -1px;
      .Dropdown--input {
        padding-left: var(--space-2);
      }
    }
    .clearButton {
      font-size: var(--font-sm);
      cursor: pointer;
    }
  }
`;

const SwitchTab = styled.div`
  margin-bottom: 28px;
  padding: var(--space-1);
  font-weight: bold;
  background: var(--color-border-secondary);
  margin: 0 auto;
  border-radius: var(--radius-pill);
  width: 187px;
  > span {
    cursor: pointer;
    height: 24px;
    line-height: 24px;
    border-radius: var(--radius-pill);
    color: var(--color-text-secondary);
    width: 50%;
    text-align: center;
    display: inline-block;
    &.active {
      color: var(--color-primary-text);
      background: var(--color-background-primary);
    }
    &:hover {
      color: var(--color-primary-text);
    }
  }
`;

const NEW_FILTER_QUERY_TYPE = {
  IMMEDIATELY: 1,
  CLICK: 2,
};

const tabs = [
  {
    name: _l('新的筛选'),
    type: 1,
  },
  {
    name: _l('已保存'),
    type: 2,
  },
];

function Filters(props: FiltersPanelProps, ref: ForwardedRef<FiltersHandle>) {
  const {
    style = {},
    maxHeight = 543,
    projectId,
    appId,
    viewId,
    worksheetId,
    isCharge,
    popupVisible,
    columns,
    showSavedFilters = true,
    sheetSwitchPermit = [],
    state,
    actions,
    onHideFilterPopup = () => {},
    onChange = () => {},
    filterResigned = true,
  } = props;
  const conRef = useRef<HTMLDivElement>(null);
  const cache = useRef<FilterPanelCache>({});
  const base = { projectId, appId, worksheetId, isCharge };
  const filterWhiteKeys = _.flatten(Object.values(CONTROL_FILTER_WHITELIST).map(group => group.keys));
  const showWorkflowControl = isOpenPermit(permitList.sysControlSwitch, sheetSwitchPermit, viewId);
  const controls: FormControl[] = columns
    .filter(o => (md.global.Account.isPortal ? !_.includes(['ownerid', 'caid', 'uaid'], o.controlId) : true))
    .filter(c => (c.controlPermissions || '111')[0] === '1')
    .map(redefineComplexControl)
    .filter(c => _.includes(filterWhiteKeys, c.type))
    .filter(c => !(c.type === 38 && c.enumDefault === 3))
    .sort((a, b) => (Number(a.row) * 10 + Number(a.col) > Number(b.row) * 10 + Number(b.col) ? 1 : -1));
  const { loading, filters = [], editingFilter, activeFilter, needSave, nameIsUpdated } = state;
  const {
    editFilter,
    copyFilter,
    loadFilters,
    addFilter,
    addCondition,
    deleteFilter,
    toggleFilterType,
    setActiveFilter,
    sortFilters,
  } = actions;
  const [activeTab, setActiveTab] = useState(
    (() => {
      const newType = localStorage.getItem('worksheetFilters_activeTab');
      return newType === '2' && showSavedFilters ? 2 : 1;
    })(),
  );
  const [queryType, setQueryType] = useState<number | undefined>(NEW_FILTER_QUERY_TYPE.IMMEDIATELY);
  const [queryFlag, setQueryFlag] = useState<number | undefined>();
  const [queryButtonDisabled, setQueryButtonDisabled] = useState(false);
  const isSavedEditing = !!editingFilter && !/^new/.test(String(editingFilter.id));
  const isNewEditing = !!editingFilter && /^new/.test(String(editingFilter.id));
  const conditionsIsEmpty =
    editingFilter &&
    _.isEmpty(editingFilter.conditions) &&
    !_.some(editingGroups(editingFilter).map(g => g.conditions.length));

  function updateActiveTab(newType: number) {
    setActiveTab(newType);
    localStorage.setItem('worksheetFilters_activeTab', String(newType));
  }

  function filterAddConditionControls(controls: FormControl[]): FormControl[] {
    return filterOnlyShowField(
      showWorkflowControl
        ? controls
        : controls.filter(
            (c: FormControl) =>
              !_.includes(
                WORKFLOW_SYSTEM_CONTROL.map(c => c.controlId),
                c.controlId,
              ),
          ),
    );
  }

  function filterWorksheet(filter?: EditingFilter) {
    const filterControls = filter && formatForSave(filter);
    const isClear = !filter || _.isEmpty(editingGroups(filter).filter(g => g.conditions.length));

    if ((filterControls && !_.isEmpty(filterControls)) || isClear) {
      onChange({
        filterControls,
      });
      setQueryButtonDisabled(true);
    }

    if (filter && String(filter.id).startsWith('new')) {
      setActiveFilter();
    }
  }

  function handleTriggerFilter(filter?: EditingFilter) {
    setActiveFilter(filter);
    filterWorksheet(filter);
  }

  function handleAddNewFilter() {
    addFilter();
    setTimeout(() => {
      if (conRef.current) {
        conRef.current.querySelector<HTMLElement>('.addFilterCondition > span')?.click();
      }
    }, 80);
  }

  useEffect(() => {
    if (!showSavedFilters) {
      return;
    }

    if (!worksheetId) return;
    loadFilters(worksheetId, data => {
      if (!_.isEmpty(data) && !cache.current.callFromColumn) {
        updateActiveTab(2);
      }
    });
  }, []);
  useEffect(() => {
    if (
      state.editingFilter &&
      (queryType !== NEW_FILTER_QUERY_TYPE.CLICK || cache.current.queryFlag !== queryFlag || conditionsIsEmpty)
    ) {
      filterWorksheet(state.editingFilter);
      cache.current.queryFlag = queryFlag;
    }
  }, [state.editingFilterVersion, queryFlag]);
  useEffect(() => {
    setQueryButtonDisabled(false);
  }, [state.editingFilterVersion]);
  useEffect(() => {
    if (
      isNewEditing &&
      !get(cache, 'current.editingFilter') &&
      state.editingFilter &&
      includes([14, 34, 36, 40, 41], _.get(state, 'editingFilter.conditionsGroups.0.conditions.0.control.type'))
    ) {
      filterWorksheet(state.editingFilter);
    }

    cache.current.editingFilter = state.editingFilter;
  }, [state.editingFilter]);
  useEffect(() => {
    if (popupVisible && state.editingFilter) {
      const filteredConditions = filterUnavailableConditions(
        (state.editingFilter.conditionsGroups || []).map(c => ({
          ...c,
          isGroup: true,
        })),
        'conditions',
      );
      editFilter(
        filteredConditions.length
          ? {
              ...state.editingFilter,
              conditionsGroups: filteredConditions,
            }
          : undefined,
      );
    }

    if (popupVisible && !loading && String(activeTab) === '2' && !filters.length) {
      setActiveTab(1);
    }
  }, [popupVisible]);
  useImperativeHandle(ref, () => ({
    addFilterByControl: (control: FormControl) => {
      cache.current.callFromColumn = true;
      const newControl = redefineComplexControl(control);
      updateActiveTab(1);
      if (isNewEditing && editingFilter) {
        addCondition(newControl, editingGroups(editingFilter).length - 1);
      } else {
        addFilter({ defaultCondition: getDefaultCondition(newControl) });
      }
    },
  }));
  useEffect(() => {
    if (!loading && String(activeTab) === '2' && !filters.length) {
      setActiveTab(1);
    }
  }, [loading]);
  return (
    <Con className="pdFilterPanel" ref={conRef} style={style}>
      {!isSavedEditing && showSavedFilters && (
        <SwitchTab>
          {tabs.map(tab => (
            <span
              key={tab.type}
              className={activeTab === tab.type ? 'active' : ''}
              onClick={() => {
                updateActiveTab(tab.type);
              }}
            >
              {tab.name}
            </span>
          ))}
        </SwitchTab>
      )}
      {loading ? (
        <div style={{ padding: 10 }}>
          <Skeleton
            style={{ flex: 1 }}
            direction="column"
            widths={['30%', '40%', '90%', '60%']}
            active
            itemStyle={{ marginBottom: '10px' }}
          />
        </div>
      ) : (
        <Fragment>
          {activeTab === 1 && (
            <Fragment>
              {conditionsIsEmpty === false && (
                <div className="queryTypeSelectWrapper">
                  <div className="label">{_l('筛选模式:')}</div>
                  <Dropdown
                    value={queryType}
                    data={[
                      {
                        text: _l('即时生效'),
                        value: NEW_FILTER_QUERY_TYPE.IMMEDIATELY,
                      },
                      {
                        text: _l('点击查询后生效'),
                        value: NEW_FILTER_QUERY_TYPE.CLICK,
                      },
                    ]}
                    onChange={value => {
                      setQueryType(value);
                      if (value === NEW_FILTER_QUERY_TYPE.IMMEDIATELY) {
                        filterWorksheet(state.editingFilter);
                      }
                    }}
                  />
                  <div className="flex"></div>
                  <div className="clearButton colorPrimary" onClick={() => actions.clearConditions()}>
                    {_l('清空')}
                  </div>
                </div>
              )}
              {isNewEditing && editingFilter && !conditionsIsEmpty && (
                <FilterDetail
                  maxHeight={maxHeight}
                  canEdit
                  supportGroup
                  showQueryButton={queryType === NEW_FILTER_QUERY_TYPE.CLICK}
                  queryButtonDisabled={queryButtonDisabled || conditionsIsEmpty}
                  hideSave={!formatForSave(editingFilter).length || !showSavedFilters}
                  base={base}
                  filter={editingFilter}
                  actions={actions}
                  controls={controls}
                  setActiveTab={updateActiveTab}
                  onBack={() => editFilter(undefined)}
                  onAddCondition={() => {
                    setActiveFilter(editingFilter);
                  }}
                  handleTriggerFilter={handleTriggerFilter}
                  filterResigned={filterResigned}
                  filterAddConditionControls={filterAddConditionControls}
                  onQuery={() => setQueryFlag(Math.random())}
                />
              )}
              {(!editingFilter || conditionsIsEmpty) && (
                <Empty
                  isNew
                  maxHeight={maxHeight}
                  controls={filterAddConditionControls(controls)}
                  onAdd={(selectedControl: FormControl) => {
                    const defaultCondition = getDefaultCondition(selectedControl);
                    setTimeout(() => {
                      const dom = document.querySelector('.keyStr_' + defaultCondition.keyStr + ' .ant-select-content');

                      if (dom instanceof HTMLElement) {
                        dom.click();
                      }
                    }, 100);
                    addFilter({ defaultCondition });
                  }}
                />
              )}
            </Fragment>
          )}
          {activeTab === 2 && (
            <Fragment>
              {!isSavedEditing && (
                <SavedFilters
                  maxHeight={maxHeight}
                  isCharge={isCharge}
                  controls={controls}
                  filters={filters}
                  activeFilter={activeFilter}
                  filterAddConditionControls={filterAddConditionControls}
                  triggerFilter={(f: EditingFilter) => {
                    editFilter(undefined);
                    handleTriggerFilter(f);
                  }}
                  addFilter={() => {
                    updateActiveTab(1);
                    handleAddNewFilter();
                  }}
                  onEditFilter={(filter: EditingFilter) => {
                    editFilter(filter);
                    if (!activeFilter || activeFilter.id !== filter.id) {
                      handleTriggerFilter(filter);
                    }
                  }}
                  onCopy={(filter: EditingFilter) => copyFilter({ appId, worksheetId, filter, isCharge })}
                  onDelete={(filter: EditingFilter) => {
                    deleteFilter({ appId, filter });
                    if (activeFilter && activeFilter.id === filter.id) {
                      handleTriggerFilter(undefined);
                    }
                  }}
                  onToggleFilterType={(filter: EditingFilter) =>
                    toggleFilterType({ appId, worksheetId, filter, isCharge })
                  }
                  onHideFilterPopup={onHideFilterPopup}
                  onSortEnd={(sortedIds: string[]) => {
                    sortFilters(appId, worksheetId, sortedIds);
                  }}
                />
              )}
              {isSavedEditing && editingFilter && (
                <FilterDetail
                  maxHeight={maxHeight}
                  supportGroup
                  nameIsUpdated={nameIsUpdated}
                  needSave={needSave}
                  base={base}
                  filter={editingFilter}
                  actions={actions}
                  controls={controls}
                  setActiveTab={updateActiveTab}
                  onBack={(needSetOriginFilter?: boolean) => {
                    if (needSetOriginFilter) {
                      const originFilter = _.find(filters, f => f.id === editingFilter.id);

                      if (originFilter) {
                        handleTriggerFilter(originFilter);
                      }
                    }

                    editFilter(undefined);
                  }}
                  handleTriggerFilter={handleTriggerFilter}
                  filterResigned={filterResigned}
                  filterAddConditionControls={filterAddConditionControls}
                />
              )}
            </Fragment>
          )}
        </Fragment>
      )}
    </Con>
  );
}

export default forwardRef<FiltersHandle, FiltersPanelProps>(Filters);
