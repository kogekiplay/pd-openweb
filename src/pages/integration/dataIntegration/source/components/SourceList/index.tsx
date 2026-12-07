import { Fragment, useCallback, useEffect, useState } from 'react';
import { useSetState } from 'react-use';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon, LoadDiv, ScrollView } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import dataSourceApi from '../../../../api/datasource';
import SearchInput from 'src/pages/AppHomepage/AppCenter/components/SearchInput';
import { navigateTo } from 'src/router/navigateTo';
import { formatDate } from '../../../../config';
import { DATABASE_TYPE, FROM_TYPE_TAB_LIST, ROLE_TYPE, ROLE_TYPE_TAB_LIST, SORT_TYPE } from '../../../constant';
import OptionColumn from './OptionColumn';

const FilterContent = styled.div`
  margin-top: var(--space-4);
  .searchInput {
    width: 360px;
    min-width: 360px;
    height: 36px;
  }
  .filterIcon {
    display: flex;
    justify-content: center;
    align-items: center;
    font-size: var(--font-3xl);
    width: 36px;
    height: 36px;
    border-radius: 50%;
    margin-left: var(--space-6);
    color: var(--color-text-tertiary);
    cursor: pointer;

    &:hover {
      color: var(--color-primary);
      background: var(--color-background-secondary);
    }
    &.isActive {
      color: var(--color-primary);
      background: var(--color-primary-8);
    }
  }
`;

const RedDot = styled.div`
  position: absolute;
  top: 2px;
  right: 2px;
  width: 6px;
  height: 6px;
  border-radius: var(--radius-circle);
  background-color: var(--color-error);
`;

const FilterItem = styled.div`
  display: flex;
  height: 36px;
  overflow: hidden;

  &.isExpand {
    overflow: visible !important;
    height: auto;
  }

  .itemText {
    min-width: 70px;
    font-size: var(--font-sm);
    color: var(--color-text-secondary);
    font-weight: 600;
    padding: var(--space-2) 0;
  }

  ul {
    position: relative;
    padding-right: 28px;
    li {
      display: inline-block;
      padding: 0 15px;
      margin: var(--space-1) 0 var(--space-1) var(--space-2);
      height: 28px;
      box-sizing: border-box;
      border: 1px solid var(--color-border-secondary);
      border-radius: var(--radius-pill);
      cursor: pointer;
      line-height: 26px;
      font-size: var(--font-xs);
      color: var(--color-text-title);

      &.isActive {
        font-weight: 600;
        color: var(--color-primary-text);
      }
      &:hover {
        border-color: var(--color-border-tertiary);
      }
      &::before {
        display: block;
        content: attr(title);
        font-weight: 600;
        visibility: hidden;
        overflow: hidden;
        height: 0;
      }
    }
  }

  .expandIcon {
    position: absolute;
    width: 28px;
    height: 28px;
    display: flex;
    justify-content: center;
    align-items: center;
    border-radius: var(--radius-lg);
    top: 5px;
    right: 0;
    color: var(--color-text-disabled);
    cursor: pointer;

    &:hover {
      color: var(--color-primary);
      background: var(--color-background-secondary);
    }
  }
`;

const SourceListBox = styled.div`
  .headTr {
    display: flex;
    align-items: center;
    margin: 0;
    padding: var(--space-2) 0;
    border-bottom: 1px solid var(--color-border-secondary);

    .sortIcon {
      color: var(--color-text-disabled);
      height: 8px;

      &.selected {
        color: var(--color-primary);
      }
    }
  }

  .dataItem {
    display: flex;
    align-items: center;
    margin: 0;
    padding: var(--space-3) 0;
    border-bottom: 1px solid var(--color-border-secondary);

    .titleText,
    .taskNum {
      font-size: var(--font-md);
      font-weight: 700;
    }

    &:hover {
      background: var(--color-background-card);
      .titleText {
        color: var(--color-primary-text);
      }
    }

    .titleIcon {
      display: inline-flex;
      justify-content: center;
      align-items: center;
      width: 32px;
      height: 32px;
      border-radius: var(--radius-xl);
      margin-right: var(--space-2);
      font-size: var(--font-lg);
      min-width: 32px;
      .svg-icon {
        width: 20px;
        height: 20px;
      }
    }
  }

  .optionIcon {
    display: inline-flex;
    justify-content: center;
    align-items: center;
    width: 32px;
    height: 32px;
    border-radius: 50%;
    color: var(--color-text-tertiary);
    background: var(--color-background-primary);

    &:hover {
      color: var(--color-primary);
      background: var(--color-background-primary) !important;
    }
  }

  .name,
  .address {
    padding-right: var(--space-2);
    width: 0;
  }

  .name {
    flex: 6;
  }
  .createTime {
    flex: 4;
  }
  .address,
  .roleType,
  .taskNum {
    flex: 2;
  }
  .option {
    flex: 1;
  }
`;

const NoDataWrapper = styled.div`
  text-align: center !important;
  .iconCon {
    width: 130px;
    height: 130px;
    line-height: 130px;
    background: var(--color-background-secondary);
    border-radius: 50%;
    margin: 64px auto 0;
    color: var(--color-text-tertiary);
  }
`;

let ajaxPromise: ApiResult | undefined;
let sortFlag = 0;

const sortTypes = [null, SORT_TYPE.ASC, SORT_TYPE.DESC];

type DataSourceEntry = { hosts: string[]; [key: string]: any };
type SourceColumn = {
  dataIndex: string;
  title?: React.ReactNode;
  renderTitle?: () => React.ReactNode;
  render?: (item: any) => React.ReactNode;
  [key: string]: any;
};
type SourceListProps = {
  flag?: string | number | boolean | undefined;
  currentProjectId?: string | undefined;
  [key: string]: any;
};

export default function SourceList(props: SourceListProps) {
  const { flag } = props;
  const [fetchState, setFetchState] = useSetState({
    pageNo: 0,
    loading: true,
    noMore: false,
    roleType: 'ALL',
    fromType: 'ALL',
    dsType: 'ALL',
    keyWords: '',
    sort: { fieldName: '', sortDirection: null as string | null | undefined },
  });
  const [sourceList, setSourceList] = useState<any[]>([]);
  const [isFilterExpand, setIsFilterExpand] = useState(false);
  const [showFilter, setShowFilter] = useState(false);
  const [dsTabList, setDsTabList] = useState<Array<{ key: string; text: string }>>([]);
  const FILTER_TYPES = [
    { title: _l('作为'), data: ROLE_TYPE_TAB_LIST, key: 'roleType', hasExpand: false },
    { title: _l('来源'), data: FROM_TYPE_TAB_LIST, key: 'fromType', hasExpand: false },
    { title: _l('源类型'), data: dsTabList, key: 'dsType', hasExpand: false },
  ];

  const getTypes = () => {
    //获取数据源类型列表
    const getTypeParams = {
      projectId: props.currentProjectId,
      onlyRelatedTask: false,
      onlyCreated: false,
    };
    dataSourceApi.getTypes(getTypeParams).then(res => {
      if (res && _.isArray(res)) {
        const list = res
          .filter(item => item.type !== DATABASE_TYPE.APPLICATION_WORKSHEET)
          .map(item => {
            return { key: item.type, text: item.name };
          });
        setDsTabList([{ key: 'ALL', text: _l('全部') }, ...list]);
      }
    });
  };

  //获取数据源列表
  const onFetch = () => {
    if (!fetchState.loading) return;
    if (ajaxPromise) ajaxPromise.abort();
    //数据源列表请求参数
    const params = {
      projectId: props.currentProjectId,
      pageNo: fetchState.pageNo,
      pageSize: 50,
      searchBody: fetchState.keyWords,
      roleType: fetchState.roleType,
      fromType: fetchState.fromType === 'ALL' ? null : fetchState.fromType,
      dsType: fetchState.dsType === 'ALL' ? null : fetchState.dsType,
      sort: fetchState.sort,
    };

    ajaxPromise = dataSourceApi.list(params);
    ajaxPromise.then(result => {
      if (result && result.content && _.isArray(result.content)) {
        const list = result.content.map((item: DataSourceEntry) => {
          return {
            ...item,
            address: item.hosts[0]!.split(':')[0],
          };
        });
        setSourceList(fetchState.pageNo > 0 ? sourceList.concat(list) : list);
        setFetchState({ loading: false, noMore: result.content.length < 50 });
      }
    });
  };

  const onSearch = useCallback(
    _.debounce(value => {
      setFetchState({ loading: true, pageNo: 0, keyWords: value });
    }, 500),
    [],
  );

  useEffect(onFetch, [
    fetchState.loading,
    fetchState.pageNo,
    fetchState.roleType,
    fetchState.fromType,
    fetchState.dsType,
    fetchState.keyWords,
    fetchState.sort,
  ]);

  const onScrollEnd = () => {
    if (!fetchState.noMore && !fetchState.loading) {
      setFetchState({ loading: true, pageNo: fetchState.pageNo + 1 });
    }
  };

  useEffect(() => {
    setFetchState({ loading: true, pageNo: 0 });
  }, [flag]);

  const columns: SourceColumn[] = [
    {
      dataIndex: 'name',
      title: _l('数据源'),
      render: item => {
        return (
          <div
            className="flexRow alignItemsCenter pLeft8 pointer"
            onClick={() => navigateTo('/integration/sourceDetail/' + item.id)}
          >
            <Tooltip title={_.get(item, 'dsTypeInfo.name')}>
              <div className="titleIcon" style={{ background: _.get(item, 'dsTypeInfo.iconBgColor') }}>
                <svg className="icon svg-icon" aria-hidden="true">
                  <use xlinkHref={`#icon${_.get(item, 'dsTypeInfo.className')}`} />
                </svg>
              </div>
            </Tooltip>
            <span title={item.name} className="titleText overflow_ellipsis">
              {item.name}
            </span>
          </div>
        );
      },
    },
    {
      dataIndex: 'address',
      title: _l('地址'),
      render: item => {
        return (
          <div title={item.address} className="textSecondary overflow_ellipsis">
            {item.address}
          </div>
        );
      },
    },
    {
      dataIndex: 'roleType',
      title: _l('作为'),
      render: item => {
        return item.roleType === ROLE_TYPE.SOURCE ? (
          <span>{_l('源')}</span>
        ) : item.roleType === ROLE_TYPE.DEST ? (
          <span>{_l('目的地')}</span>
        ) : item.roleType === ROLE_TYPE.ALL ? (
          <span>{_l('源 / 目的地')}</span>
        ) : (
          <span>-</span>
        );
      },
    },
    {
      dataIndex: 'taskNum',
      renderTitle: () => {
        return (
          <div
            className="flexRow pointer"
            onClick={() => {
              if (fetchState.sort.fieldName !== 'taskNum') {
                sortFlag = 1;
              } else {
                sortFlag = sortFlag === 2 ? 0 : sortFlag + 1;
              }

              setFetchState({
                loading: true,
                pageNo: 0,
                sort: { fieldName: sortFlag === 0 ? '' : 'taskNum', sortDirection: sortTypes[sortFlag] },
              });
            }}
          >
            <span>{_l('同步任务')}</span>
            <div className="flexColumn mLeft6">
              <Icon
                icon="arrow-up"
                className={cx('sortIcon', {
                  selected: fetchState.sort.fieldName === 'taskNum' && fetchState.sort.sortDirection === SORT_TYPE.ASC,
                })}
              />
              <Icon
                icon="arrow-down"
                className={cx('sortIcon', {
                  selected: fetchState.sort.fieldName === 'taskNum' && fetchState.sort.sortDirection === SORT_TYPE.DESC,
                })}
              />
            </div>
          </div>
        );
      },
    },
    {
      dataIndex: 'createTime',
      renderTitle: () => {
        return (
          <div
            className="flexRow pointer"
            onClick={() => {
              if (fetchState.sort.fieldName !== 'createTime') {
                sortFlag = 1;
              } else {
                sortFlag = sortFlag === 2 ? 0 : sortFlag + 1;
              }

              setFetchState({
                loading: true,
                pageNo: 0,
                sort: { fieldName: sortFlag === 0 ? '' : 'createTime', sortDirection: sortTypes[sortFlag] },
              });
            }}
          >
            <span>{_l('创建时间')}</span>
            <div className="flexColumn mLeft6">
              <Icon
                icon="arrow-up"
                className={cx('sortIcon', {
                  selected:
                    fetchState.sort.fieldName === 'createTime' && fetchState.sort.sortDirection === SORT_TYPE.ASC,
                })}
              />
              <Icon
                icon="arrow-down"
                className={cx('sortIcon', {
                  selected:
                    fetchState.sort.fieldName === 'createTime' && fetchState.sort.sortDirection === SORT_TYPE.DESC,
                })}
              />
            </div>
          </div>
        );
      },
      render: item => {
        return (
          <div className="pRight8">
            <span>{item.creatorName}</span>
            <span className="textTertiary">{_l(' 创建于 %0', formatDate(item.createTime))}</span>
          </div>
        );
      },
    },
    {
      dataIndex: 'option',
      title: '',
      renderTitle: () => {
        return (
          <Tooltip title={_l('刷新')}>
            <div className="optionIcon" onClick={() => setFetchState({ loading: true, pageNo: 0 })}>
              <Icon icon="refresh1" className="Font18 pointer" />
            </div>
          </Tooltip>
        );
      },
      render: item => (
        <OptionColumn
          currentProjectId={props.currentProjectId!}
          sourceId={item.id}
          sourceList={sourceList}
          setSourceList={setSourceList}
        />
      ),
    },
  ];

  return (
    <Fragment>
      <FilterContent>
        <div className="flexRow">
          <SearchInput
            className="searchInput"
            placeholder={_l('搜索数据源名称 / 地址 / 创建人')}
            value={fetchState.keyWords}
            onChange={onSearch}
          />
          <div className="relative">
            <Icon
              icon="filter"
              className={cx('filterIcon', { isActive: showFilter })}
              onClick={() => {
                setShowFilter(!showFilter);
                !showFilter && !dsTabList.length && getTypes();
              }}
            />
            {!showFilter &&
              [fetchState.roleType, fetchState.fromType, fetchState.dsType].filter(item => item === 'ALL').length !==
                3 && <RedDot />}
          </div>
        </div>

        {showFilter && (
          <div className="mTop16">
            {!dsTabList.length ? (
              <LoadDiv />
            ) : (
              FILTER_TYPES.map((list, i) => {
                return (
                  <FilterItem key={i} className={cx({ isExpand: list.hasExpand && isFilterExpand })}>
                    <div className="itemText">{list.title}</div>
                    <ul>
                      {list.data.map((item, index) => (
                        <li
                          key={index}
                          title={item.text}
                          className={cx({ isActive: item.key === fetchState[list.key as keyof typeof fetchState] })}
                          onClick={() => setFetchState({ loading: true, pageNo: 0, [list.key]: item.key })}
                        >
                          {item.text}
                        </li>
                      ))}

                      {list.hasExpand && (
                        <Icon
                          icon={isFilterExpand ? 'arrow-up' : 'arrow-down'}
                          className="expandIcon"
                          onClick={() => setIsFilterExpand(!isFilterExpand)}
                        />
                      )}
                    </ul>
                  </FilterItem>
                );
              })
            )}
          </div>
        )}
      </FilterContent>

      <SourceListBox>
        <div className="headTr mTop25">
          {columns.map((item, index) => {
            return (
              <div key={index} className={`${item.dataIndex}`}>
                {item.renderTitle ? item.renderTitle() : item.title}
              </div>
            );
          })}
        </div>
      </SourceListBox>

      <ScrollView className="flex" onScrollEnd={onScrollEnd}>
        {fetchState.pageNo === 0 && fetchState.loading ? (
          <LoadDiv className="mTop10" />
        ) : (
          <SourceListBox>
            {sourceList && sourceList.length > 0 ? (
              sourceList.map((sourceItem, i) => {
                return (
                  <div key={i} className="dataItem">
                    {columns.map((item, j) => {
                      return (
                        <div key={`${i}-${j}`} className={`${item.dataIndex}`}>
                          {item.render ? item.render(sourceItem) : sourceItem[item.dataIndex]}
                        </div>
                      );
                    })}
                  </div>
                );
              })
            ) : (
              <NoDataWrapper>
                <span className="iconCon InlineBlock TxtCenter ">
                  <Icon icon="storage" className="Font64 TxtMiddle" />
                </span>
                <p className="textTertiary mTop20 mBottom0">{_l('暂无数据')}</p>
              </NoDataWrapper>
            )}
          </SourceListBox>
        )}
      </ScrollView>

      {fetchState.pageNo > 0 && fetchState.loading && <LoadDiv className="mTop10" />}
    </Fragment>
  );
}
