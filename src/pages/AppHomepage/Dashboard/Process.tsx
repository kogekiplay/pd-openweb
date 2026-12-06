import React, { lazy, Suspense, useEffect, useState } from 'react';
import cx from 'classnames';
import _ from 'lodash';
import todoEmpty from 'staticfiles/images/todolist.png';
import styled from 'styled-components';
import { Icon, LoadDiv } from 'ming-ui';
import instanceVersionApi from 'src/pages/workflow/api/instanceVersion';
import { getStateParam, TABS } from 'src/pages/workflow/MyProcess/config';
import { getTodoCount } from 'src/pages/workflow/MyProcess/Entry';

const Wrapper = styled.div`
  height: 100%;
  display: flex;
  flex-direction: column;
  .finishedCon {
    padding: var(--space-2) 10px;
    border-radius: var(--radius-sm);
    color: var(--color-text-tertiary);
    font-size: var(--font-md);
    cursor: pointer;
    &:hover {
      background: var(--color-background-hover);
    }
  }
  .processItem {
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    border-radius: var(--radius-md);
    cursor: pointer;

    .countText {
      font-size: 28px;
      font-weight: bold;
      font-family: Arial;
      .icon {
        color: var(--color-success);
      }
    }

    &:hover {
      background: var(--color-background-hover);
    }
  }
  .divider {
    margin: var(--space-5);
    width: 1px;
    background: var(--color-border-primary);
  }
`;
const TodoTabList = styled.div`
  height: 48px;
  display: flex;
  align-items: center;
  padding: 0 var(--space-2) 0px var(--space-5);
  .tabItem {
    display: flex;
    align-items: center;
    position: relative;
    padding: var(--space-2) var(--space-3);
    border-radius: var(--radius-sm);

    .itemText {
      font-size: var(--font-md);
      font-weight: bold;
    }
    .itemCount {
      width: auto;
      margin-left: var(--space-1);
      height: 20px;
      line-height: 20px;
      padding: 0 6px;
      border-radius: var(--radius-pill);
      background: var(--color-error-bg);
      color: var(--color-error-text);
      font-size: var(--font-xs);
      font-weight: bold;
    }

    &::after {
      content: '';
      position: absolute;
      height: 3px;
      left: 8px;
      right: 8px;
      bottom: 0px;
      display: inline-block;
    }
    &.isCur {
      font-weight: bold;
      color: ${({ themeColor }) => themeColor};
      &::after {
        background-color: ${({ themeColor }) => themeColor};
      }
      &:hover {
        background: var(--color-background-hover) !important;
      }
    }
    &:hover {
      background: var(--color-background-hover);
    }
  }

  .viewAll {
    display: flex;
    align-items: center;
    padding: 6px var(--space-1) 6px 10px;
    border-radius: var(--radius-sm);
    color: var(--color-text-tertiary);
    cursor: pointer;
    &:hover {
      background-color: var(--color-background-hover);
    }
  }
`;
const DataListWrapper = styled.div`
  padding: 0 var(--space-5);
  overflow: auto;
  height: 180px;
  &.displayComplete {
    min-height: 36px;
    max-height: 180px;
    height: auto;
  }
  .listItem {
    display: flex;
    align-items: center;
    width: 100%;
    height: 36px;
    padding: 0 6px;
    border-radius: var(--radius-sm);
    cursor: pointer;
    transition: background-color 0.16s ease;
    &:hover,
    &:focus-visible {
      background: var(--color-background-hover);
      .rightText {
        opacity: 0;
        transform: translateY(-2px);
        pointer-events: none;
      }
      .dateText {
        opacity: 1;
        transform: translateY(0);
        pointer-events: auto;
      }
    }
    &:focus-visible {
      outline: none;
      box-shadow: inset 0 0 0 2px var(--pd-focus-ring, var(--color-primary-focus));
    }
    img {
      width: 20px;
      min-width: 20px;
      height: 20px;
      border-radius: 50%;
    }
    .metaSlot {
      display: grid;
      align-items: center;
      justify-items: end;
      flex-shrink: 0;
      margin-left: var(--space-3);
      min-width: 135px;
      max-width: 180px;
    }
    .rightText,
    .dateText {
      grid-area: 1 / 1;
      transition:
        opacity 0.16s ease,
        transform 0.16s ease;
    }
    .rightText {
      color: var(--color-text-tertiary);
      max-width: 180px;
      text-align: right;
      opacity: 1;
      transform: translateY(0);
    }
    .dateText {
      opacity: 0;
      transform: translateY(2px);
      pointer-events: none;
      text-align: right;
      white-space: nowrap;
      span {
        color: var(--color-text-tertiary);
      }
      .openIcon {
        width: 28px;
        height: 28px;
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: var(--radius-sm);
        margin-left: var(--space-3);
        cursor: pointer;
        &:hover {
          background: var(--color-background-hover);
        }
      }
    }
    @media (hover: none) {
      .metaSlot {
        display: flex;
        align-items: center;
        gap: var(--space-2);
        min-width: auto;
        max-width: 240px;
      }
      .rightText,
      .dateText {
        grid-area: auto;
        opacity: 1;
        transform: none;
        pointer-events: auto;
        transition: none;
      }
      .rightText {
        max-width: 130px;
      }
      &:hover {
        .rightText,
        .dateText {
          opacity: 1;
          transform: none;
        }
      }
    }
  }
  .allBtn {
    width: fit-content;
    height: 32px;
    line-height: 32px;
    padding: 0 var(--space-5);
    border-radius: var(--radius-sm);
    margin-top: var(--space-4);
    cursor: pointer;
    color: ${({ themeColor }) => themeColor};
    background: ${({ btnColor }) => btnColor};
    &:hover {
      background: ${({ hoverColor }) => hoverColor};
    }
  }
`;
const ProcessSkeleton = styled.div`
  flex: 1;
  padding: var(--space-6) var(--space-6) var(--space-3) var(--space-6);
  .skeletonBlock {
    width: 100%;
    height: 100%;
    background-color: var(--color-background-secondary);
    border-radius: var(--radius-md);
  }
`;
const LoadableExecDialog = lazy(() => import('src/pages/workflow/components/ExecDialog'));
const LoadableMyProcess = lazy(() => import('src/pages/workflow/MyProcess'));

const processList = [
  {
    key: 'waitingApproval',
    icon: 'stamp',
    shallowIcon: 'stamp_shallow',
    text: _l('审批'),
    tab: TABS.WAITING_APPROVE,
  },
  {
    key: 'waitingWrite',
    icon: 'fill',
    shallowIcon: 'fill_shallow',
    text: _l('填写'),
    tab: TABS.WAITING_FILL,
  },
  {
    key: 'waitingExamine',
    icon: 'sending',
    shallowIcon: 'sending_shallow',
    text: _l('抄送'),
    tab: TABS.WAITING_EXAMINE,
  },
  {
    key: 'mySponsor',
    icon: 'adds',
    shallowIcon: 'adds_shallow',
    text: _l('发起'),
    tab: TABS.MY_SPONSOR,
  },
  {
    key: 'finished',
    icon: 'check_circle',
    text: _l('已完成'),
    tab: TABS.COMPLETE,
  },
];

interface DashboardTodo {
  id: string;
  workId: string;
  createDate: string;
  title?: string;
  flowNodeType?: number;
  createAccount?: { avatar?: string };
  app?: { name?: string };
  process?: { name?: string };
}

type ProcessCounts = Awaited<ReturnType<typeof getTodoCount>>;
type ProcessProps = {
  displayComplete?: boolean | undefined;
  countData: ProcessCounts & Record<string, number>;
  updateCountData: (counts: ProcessCounts) => void;
  dashboardColor: { themeColor?: string | undefined; activeColor?: string | undefined; hoverColor?: string | undefined };
  todoDisplay?: number | undefined;
  loading?: boolean | undefined;
  flag?: number | null | undefined;
  setFlag: ((timestamp: number) => void) | ((timestamp: null) => void);
  currentTheme: { processIcon?: string | undefined };
};

export default function Process(props: ProcessProps) {
  const {
    displayComplete,
    countData,
    updateCountData,
    dashboardColor,
    todoDisplay,
    loading,
    flag,
    setFlag,
    currentTheme,
  } = props;
  const [myProcess, setMyProcess] = useState<{ visible: boolean; activeTab?: number | undefined }>({
    visible: false,
  });
  const [currentTab, setCurrentTab] = useState(0);
  const [todoLoading, setTodoLoading] = useState(true);
  const [todoList, setTodoList] = useState<DashboardTodo[]>([]);
  const [selectProcess, setSelectProcess] = useState<DashboardTodo | null>(null);
  const [showViewAll, setShowViewAll] = useState(false);
  useEffect(() => {
    todoDisplay === 1 && fetchTodoList();

    if (flag) {
      getTodoCount().then(data => updateCountData(data));
    }
  }, [todoDisplay, flag]);

  const fetchTodoList = () => {
    setTodoLoading(true);
    const params = {
      pageIndex: 1,
      pageSize: 30,
      ...getStateParam(currentTab),
    };
    instanceVersionApi.getTodoList(params).then(res => {
      if (res) {
        setTodoList(res);
        setTodoLoading(false);
        setShowViewAll(res.length >= 20);
      }
    });
  };

  const handleRead = (item: DashboardTodo) => {
    const { waitingExamine, myProcessCount } = countData;
    const newList = todoList.filter(n => n.workId !== item.workId);
    setTodoList(newList);
    updateCountData({ ...countData, waitingExamine: waitingExamine - 1, myProcessCount: myProcessCount - 1 });
  };

  const handleSave = (item: DashboardTodo) => {
    const { waitingWrite, waitingApproval, waitingDispose, myProcessCount } = countData;
    const newList = todoList.filter(n => n.workId !== item.workId);
    setTodoList(newList);
    let param = null;

    if (item.flowNodeType === 3) {
      param = {
        waitingWrite: waitingWrite - 1,
      };
    }

    if (item.flowNodeType === 4) {
      param = {
        waitingApproval: waitingApproval - 1,
      };
    }

    updateCountData({ ...countData, ...param, waitingDispose: waitingDispose - 1, myProcessCount: myProcessCount - 1 });
  };

  const renderTodoList = () => {
    return (
      <React.Fragment>
        <TodoTabList themeColor={dashboardColor.themeColor}>
          {processList
            .filter(item => item.key !== 'finished')
            .map((item, index) => {
              return (
                <div
                  key={index}
                  className="flexRow alignItemsCenter pointer"
                  onClick={() => {
                    setCurrentTab(item.tab);
                    (setFlag as (timestamp: number) => void)(+new Date());
                  }}
                >
                  <div
                    className={cx('tabItem', {
                      isCur: currentTab === item.tab,
                    })}
                  >
                    <span className="itemText">{item.text}</span>
                    {!!countData[item.key] && (
                      <div className={item.key !== 'mySponsor' ? 'itemCount' : 'mLeft4 bold textTertiary'}>
                        {countData[item.key]! > 99 ? '99+' : countData[item.key]}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          <div className="flex"></div>
          <div
            className="viewAll"
            onClick={() =>
              setMyProcess({
                visible: true,
                activeTab: currentTab,
              })
            }
          >
            <span>{_l('全部')}</span>
            <Icon icon="arrow-right-border" className="mLeft5 Font16" />
          </div>
        </TodoTabList>

        {todoLoading && <LoadDiv className="mTop10" />}

        {!todoLoading && !todoList.length && (
          <div className="flex flexColumn alignItemsCenter justifyContentCenter mTop32 mBottom32">
            <img src={todoEmpty} width={80} />
            <div className="Font14">
              <span className="textSecondary">{currentTab === TABS.MY_SPONSOR ? _l('暂无流程') : _l('没有待办')}</span>
            </div>
          </div>
        )}

        {!todoLoading && !!todoList.length && (
          <DataListWrapper
            themeColor={dashboardColor.themeColor}
            btnColor={dashboardColor.activeColor}
            hoverColor={dashboardColor.hoverColor}
            className={cx({
              displayComplete,
            })}
          >
            {todoList.map((item, index) => {
              return (
                <div
                  key={item.workId || item.id || index}
                  className="listItem"
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectProcess(item)}
                  onKeyDown={e => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectProcess(item);
                    }
                  }}
                >
                  <img src={_.get(item, 'createAccount.avatar')} />
                  <div className="bold mLeft8 overflow_ellipsis" title={item.title || _l('未命名')}>
                    {item.title || _l('未命名')}
                  </div>
                  <div className="flex"></div>
                  <div className="metaSlot">
                    <div
                      className="rightText overflow_ellipsis"
                      title={`${_.get(item, 'app.name')} · ${_.get(item, 'process.name')}`}
                    >
                      {`${_.get(item, 'app.name')} · ${_.get(item, 'process.name')}`}
                    </div>
                    <div className="dateText">
                      <span>{createTimeSpan(item.createDate)}</span>
                    </div>
                  </div>
                </div>
              );
            })}
            {showViewAll && (
              <div
                className="allBtn"
                onClick={() =>
                  setMyProcess({
                    visible: true,
                    activeTab: currentTab,
                  })
                }
              >
                {_l('查看全部')}
              </div>
            )}
          </DataListWrapper>
        )}

        {selectProcess ? (
          <Suspense fallback={null}>
            <LoadableExecDialog
              id={selectProcess.id}
              workId={selectProcess.workId}
              onClose={() => setSelectProcess(null)}
              onRead={() => {
                if (currentTab === TABS.WAITING_EXAMINE) {
                  handleRead(selectProcess);
                }
              }}
              onSave={() => {
                if ([TABS.WAITING_APPROVE, TABS.WAITING_FILL].includes(currentTab)) {
                  handleSave(selectProcess);
                }
              }}
              onError={() => {
                if ([TABS.WAITING_APPROVE, TABS.WAITING_FILL].includes(currentTab)) {
                  handleSave(selectProcess);
                }

                if (currentTab === TABS.MY_SPONSOR || currentTab === TABS.COMPLETE) {
                  const newList = todoList.filter(n => n.workId !== selectProcess.workId);
                  setTodoList(newList);

                  if (currentTab === TABS.MY_SPONSOR) {
                    const { mySponsor } = countData;
                    updateCountData({ ...countData, mySponsor: mySponsor - 1 });
                  }
                }

                setSelectProcess(null);
              }}
            />
          </Suspense>
        ) : null}
      </React.Fragment>
    );
  };

  if (loading) {
    return (
      <ProcessSkeleton>
        <div
          className="skeletonBlock pd-shimmer"
          style={{
            height: todoDisplay === 1 ? 192 : 152,
          }}
        ></div>
      </ProcessSkeleton>
    );
  }

  return (
    <Wrapper>
      {todoDisplay === 1 && renderTodoList()}

      {todoDisplay !== 1 && (
        <React.Fragment>
          <div className="cardTitle">
            <div className="titleText">
              {currentTheme.processIcon && <img src={currentTheme.processIcon} />}
              {_l('流程待办')}
            </div>
            <div className="flex"></div>
            {!displayComplete && (
              <div
                className="finishedCon"
                onClick={e => {
                  e.stopPropagation();
                  setMyProcess({
                    visible: true,
                    activeTab: TABS.COMPLETE,
                  });
                }}
              >
                {_l('已完成')}
              </div>
            )}
          </div>
          <div className="flex flexRow pLeft20 pRight20">
            {processList
              .filter(item => displayComplete || item.key !== 'finished')
              .map((item, i) => (
                <React.Fragment key={i}>
                  {item.key === 'finished' && <div className="divider"></div>}
                  <div
                    className="processItem"
                    onClick={() =>
                      setMyProcess({
                        visible: true,
                        activeTab: item.tab,
                      })
                    }
                  >
                    <div className="countText">
                      {item.key !== 'finished' ? countData[item.key] || 0 : <Icon icon="event_available" />}
                    </div>
                    <div className="Font15 mBottom16">{item.text}</div>
                  </div>
                </React.Fragment>
              ))}
          </div>
        </React.Fragment>
      )}

      {myProcess.visible && (
        <Suspense fallback={null}>
          <LoadableMyProcess
            countData={countData}
            activeTab={myProcess.activeTab}
            onCancel={() => {
              setMyProcess({
                visible: false,
              });
              todoDisplay === 1 && fetchTodoList();
            }}
            updateCountData={updateCountData}
          />
        </Suspense>
      )}
    </Wrapper>
  );
}
