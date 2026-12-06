import { Component, Fragment, lazy, Suspense } from 'react';
import { Checkbox, Popover } from 'antd';
import cx from 'classnames';
import _ from 'lodash';
import { Button, Dialog, Icon, LoadDiv, ScrollView, Signature, VerifyPasswordInput } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import instanceVersion from 'src/pages/workflow/api/instanceVersion';
import ArchivedList from 'src/components/ArchivedList';
import verifyPassword from 'src/components/verifyPassword';
import { pathCompletion } from 'src/utils/common';
import Card from './Card';
import { getStateParam, TABS } from './config';
import { getTodoCount } from './Entry';
import FilterConTent from './Filter';
import FilterNav from './Filter/FilterNav';
import FilterTrigger from './Filter/FilterTrigger';
import Sort from './Filter/Sort';
import { formatDoneTypeCount, getValidApproveCards } from './selection';
import TodoEntrust from './TodoEntrust';
import './index.less';

const SECOND_TABS = {
  [TABS.COMPLETE]: [
    {
      name: _l('已处理'),
      value: {
        type: -1,
        status: '',
        resultType: '',
      },
    },
    {
      name: _l('已查看'),
      value: {
        type: 5,
        status: '',
        operationType: '',
        resultType: '',
      },
    },
    {
      name: _l('我发起的'),
      value: {
        type: 0,
        operationType: '',
        createAccountId: '',
        resultType: '',
      },
    },
  ],
};
const LoadableExecDialog = lazy(() => import('src/pages/workflow/components/ExecDialog'));
export default class MyProcess extends Component<any, any> {
  declare removeEscEvent: (() => void) | undefined;
  declare filterEl: FilterConTent | null | undefined;
  declare request: ApiResult | undefined;
  private mounted = false;
  private allReadRequest?: ApiResult;
  declare doneTypeCountRequest: ApiResult | undefined;
  declare signature: Signature | null | undefined;

  static defaultProps = {
    countData: {},
    updateCountData: () => {},
    onCancel: () => {},
  };

  constructor(props) {
    super(props);
    let stateTab = props.activeTab || TABS.WAITING_APPROVE;
    let filter = null;

    if (props.match) {
      let { type = '0', secondType = '1' } = props.match.params;
      stateTab = parseInt(type);
      secondType = parseInt(secondType);

      if (stateTab < 0 || stateTab > 4) {
        stateTab = 0;
      }

      if (stateTab === 4 && secondType >= 1 && secondType <= 3) {
        filter = SECOND_TABS[stateTab][secondType - 1].value;
      }
    }

    if (_.isUndefined(props.activeTab)) {
      const { countData } = props;

      if (countData.waitingApproval) {
        stateTab = TABS.WAITING_APPROVE;
      } else if (countData.waitingWrite) {
        stateTab = TABS.WAITING_FILL;
      } else if (countData.waitingExamine) {
        stateTab = TABS.WAITING_EXAMINE;
      }
    }

    this.state = {
      list: [],
      loading: false,
      pageIndex: 1,
      stateTab,
      isMore: true,
      pageSize: 30,
      filter,
      selectCard: null,
      approveCards: [],
      param: {},
      visible: localStorage.getItem('myProcessFilterOpen') || false,
      isLoading: true,
      isResetFilter: false,
      countData: {},
      doneTypeCount: {},
      approveType: null,
      encryptType: null,
      rejectVisible: false,
      passVisible: false,
      archivedItem: {},
      approveLoading: false,
      rejectLoading: false,
      allReadLoading: false,
    };
  }

  override componentDidMount() {
    this.mounted = true;
    this.getTodoList();
    getTodoCount().then(countData => {
      this.updateCountData(countData);
    });
    this.removeEscEvent = this.bindEscEvent();
  }

  override componentDidUpdate(_prevProps, prevState) {
    if (prevState.list !== this.state.list) {
      const approveCards = this.getApproveCards();
      if (!_.isEqual(approveCards, this.state.approveCards)) this.setState({ approveCards });
    }
    if (prevState.visible !== this.state.visible) {
      const key = 'myProcessFilterOpen';
      this.state.visible ? localStorage.setItem(key, 'true') : localStorage.removeItem(key);
    }
  }

  override componentWillUnmount() {
    this.mounted = false;
    const { request, doneTypeCountRequest, allReadRequest } = this;
    this.allReadRequest = undefined;
    allReadRequest?.abort?.();
    this.request = undefined;
    this.doneTypeCountRequest = undefined;
    request?.abort();
    doneTypeCountRequest?.abort();
    this.removeEscEvent();
  }

  getApproveCards = () => getValidApproveCards(this.state.approveCards, this.state.list as ApiPayload[]);

  updateCountData(countData) {
    if (!this.mounted) return;

    const { visible, stateTab } = this.state;
    const { updateCountData } = this.props;
    this.setState({
      countData,
    });
    updateCountData(countData);
    const tabCountMap = {
      [TABS.WAITING_APPROVE]: countData.waitingApproval,
      [TABS.WAITING_FILL]: countData.waitingWrite,
      [TABS.WAITING_EXAMINE]: countData.waitingExamine,
      [TABS.MY_SPONSOR]: countData.mySponsor,
    };
    const count = tabCountMap[stateTab];

    if (visible && count <= 0) {
      this.setState({
        visible: false,
      });
      return;
    }

    if (visible && this.filterEl) {
      this.filterEl.getTodoListFilter();
    }
  }

  bindEscEvent = () => {
    document.body.addEventListener('keydown', this.closeGlobalSearch);
    return () => document.body.removeEventListener('keydown', this.closeGlobalSearch);
  };
  closeGlobalSearch = (e: KeyboardEvent) => {
    if (e.key === 'Escape' || e.keyCode === 26) {
      const { selectCard } = this.state;
      _.isEmpty(selectCard) && this.props.onCancel();
    }
  };
  getTodoList = () => {
    const { loading, isMore } = this.state;

    if (loading || !isMore) {
      return;
    }

    this.setState({
      loading: true,
    });

    if (this.request) {
      this.request.abort();
    }

    const { pageIndex, pageSize, stateTab, filter, archivedItem } = this.state;
    const param = {
      pageSize,
      pageIndex,
      ...getStateParam(stateTab),
      ...filter,
    };
    this.setState({
      param,
    });

    if (archivedItem && archivedItem.id) {
      param.archivedId = archivedItem.id;
    }

    const { resultType, ...query } = param;
    const requestParam = resultType ? { ...query, type: resultType } : query;
    const isCurrentQuery = () =>
      this.state.stateTab === stateTab && this.state.filter === filter && this.state.archivedItem === archivedItem;
    if (pageIndex === 1 || stateTab !== TABS.COMPLETE) {
      this.doneTypeCountRequest?.abort();
      this.doneTypeCountRequest = undefined;
    }
    if (stateTab === TABS.COMPLETE && pageIndex === 1) {
      const countRequest = instanceVersion.getDoneTypeCount(requestParam, { silent: true });
      this.doneTypeCountRequest = countRequest;
      countRequest
        .then(counts => {
          if (this.doneTypeCountRequest === countRequest && isCurrentQuery()) {
            this.setState({ doneTypeCount: formatDoneTypeCount(counts) });
          }
        })
        .catch(() => {});
    }

    const request = instanceVersion.getTodoList(requestParam);
    this.request = request;
    request
      .then(result => {
        if (this.request !== request || !isCurrentQuery()) return;
        const items = Array.isArray(result) ? result : [];
        this.setState(({ list, approveCards }) => {
          const nextList = list.concat(items);
          return {
            list: nextList,
            approveCards: getValidApproveCards(approveCards, nextList),
            isLoading: false,
            loading: false,
            pageIndex: pageIndex + 1,
            isMore: items.length === pageSize,
          };
        });
      })
      .catch(() => {
        if (this.request === request && isCurrentQuery()) this.setState({ loading: false, isLoading: false });
      });
  };
  handleChangeTab = (tab: number) => {
    const { filter, archivedItem } = this.state;
    const isSame = tab === this.state.stateTab;
    this.setState(
      {
        stateTab: tab,
        loading: false,
        isLoading: true,
        pageIndex: 1,
        isMore: true,
        list: [],
        filter: _.isEmpty(archivedItem)
          ? isSame
            ? filter
            : null
          : {
              startDate: filter.startDate,
              endDate: filter.endDate,
            },
      },
      this.getTodoList,
    );
    getTodoCount({
      archivedId: archivedItem.id,
    }).then(countData => {
      this.updateCountData(countData);
    });
  };
  handleScroll = () => {
    this.getTodoList();
  };
  handleAlreadyRead = item => {
    instanceVersion
      .batch({
        id: item.id,
        workId: item.workId,
      })
      .then(result => {
        if (result) {
          alert(_l('操作成功'));
          this.handleRead(item);
        }
      });
  };
  handleAllRead = async () => {
    if (this.allReadRequest) return;
    const { filter } = this.state;
    const request = instanceVersion.batch({ type: 5, ...filter });
    this.allReadRequest = request;
    this.setState({ allReadLoading: true });
    try {
      const result = await request;
      if (this.allReadRequest !== request || !result) return;
      alert(_l('操作成功'));
      this.setState({ list: [], isMore: false, isResetFilter: true, visible: false });
      getTodoCount()
        .then(countData => {
          if (this.mounted) this.updateCountData(countData);
        })
        .catch(() => {});
    } catch {
      // The API handles error feedback. Keep the list available for a retry.
    } finally {
      if (this.allReadRequest === request) {
        this.allReadRequest = undefined;
        this.setState({ allReadLoading: false });
      }
    }
  };
  handleRead = item => {
    const { list, visible } = this.state;
    const countData = _.isEmpty(this.props.countData) ? this.state.countData : this.props.countData;
    const { waitingExamine, myProcessCount } = countData;
    const newList = list.filter(n => n.workId !== item?.workId);
    this.setState({
      list: newList,
      visible: newList.length ? visible : false,
    });
    this.updateCountData({ ...countData, waitingExamine: waitingExamine - 1, myProcessCount: myProcessCount - 1 });
  };
  hanndleApprove = (approveType: number, batchType: string) => {
    const approveCards = this.getApproveCards();
    const rejectCards = approveCards.filter(c => '5' in (_.get(c, 'flowNode.btnMap') || {}));
    const cards = approveType === 5 ? rejectCards : approveCards;
    if (!cards.length) return;
    const signatureCard = cards.filter(card => (_.get(card.flowNode, batchType) || []).includes(1));
    const encryptCard = cards.filter(card => _.get(card.flowNode, 'encrypt'));

    if (signatureCard.length || encryptCard.length) {
      if (signatureCard.length) {
        this.setState({
          approveType: approveType,
        });
      }

      if (encryptCard.length) {
        this.setState({
          encryptType: approveType,
        });
      }
    } else {
      this.handleBatchApprove(null, approveType);
    }
  };
  handleBatchApprove = (signature, approveType) => {
    const batchType = approveType === 4 ? 'auth.passTypeList' : 'auth.overruleTypeList';
    const approveCards = this.getApproveCards();
    const rejectCards = approveCards.filter(c => '5' in (_.get(c, 'flowNode.btnMap') || {}));
    const cards = approveType === 5 ? rejectCards : approveCards;
    if (!cards.length || this.state.approveLoading || this.state.rejectLoading) return;
    const selects = cards.map(({ id, workId, flowNode }: { workId?: string; [key: string]: any }) => {
      const data = {
        id,
        workId,
        opinion: '',
        opinionType: 3,
      };

      if ((_.get(flowNode, batchType) || []).includes(1)) {
        return { ...data, signature };
      } else {
        return data;
      }
    });

    if (approveType === 4) {
      this.setState({
        approveLoading: true,
      });
    }

    if (approveType === 5) {
      this.setState({
        rejectLoading: true,
      });
    }

    instanceVersion
      .batch2({
        type: 4,
        batchOperationType: approveType,
        selects,
      })
      .then(result => {
        const { success = [], fail = [] } = result;

        const callBack = () => {
          alert(_l('操作成功'));
          this.setState({
            approveCards: [],
            approveLoading: false,
            rejectLoading: false,
          });
          this.handleChangeTab(TABS.WAITING_APPROVE);
          getTodoCount().then(countData => {
            this.updateCountData(countData);
          });
        };

        if (!success.length && !fail.length) {
          callBack();
          return;
        }

        if (success.length === 1 && !fail.length) {
          callBack();
          return;
        }

        Dialog.confirm({
          width: 480,
          title: <span className="bold">{_l('批量审批结果')}</span>,
          description: (
            <div>
              {success.length && !fail.length ? (
                <div className="flexColumn alignItemsCenter justifyContentCenter mTop20">
                  <Icon
                    icon="check_circle1"
                    className="Font64"
                    style={{
                      color: 'var(--color-success)',
                    }}
                  />
                  <div className="textPrimary Font18 mTop20 mBottom50">
                    {_l('成功')}
                    {': '}
                    <span
                      dangerouslySetInnerHTML={{
                        __html: _l(
                          '%0 条',
                          `<span style="color: var(--color-success-text);font-weight: bold;">${success.length}</span>`,
                        ),
                      }}
                    />
                  </div>
                </div>
              ) : (
                !!(success.length || fail.length) && (
                  <Fragment>
                    {!!fail.length && (
                      <div className="textPrimary">{_l('已完成批量操作，部分记录处理失败，请查看详情')}</div>
                    )}
                    {!!success.length && (
                      <div className="flexRow alignItemsCenter mTop10">
                        <Icon
                          icon="check_circle1"
                          className="Font24 mRight5"
                          style={{
                            color: 'var(--color-success)',
                          }}
                        />
                        <div className="textPrimary Font18">
                          {_l('成功')}
                          {': '}
                          <span
                            dangerouslySetInnerHTML={{
                              __html: _l(
                                '%0 条',
                                `<span style="color: var(--color-success-text);">${success.length}</span>`,
                              ),
                            }}
                          />
                        </div>
                      </div>
                    )}
                    {!!fail.length && (
                      <div className="flexRow mTop10">
                        <Icon
                          icon="report"
                          className="Font24 mRight5"
                          style={{
                            color: 'var(--color-error)',
                          }}
                        />
                        <div className="w100">
                          <div className="textPrimary Font18 mBottom5">
                            {_l('异常')}
                            {': '}
                            <span
                              dangerouslySetInnerHTML={{
                                __html: _l('%0 条', `<span style="color: var(--color-error-text);">${fail.length}</span>`),
                              }}
                            />
                          </div>
                          <div
                            style={{
                              maxHeight: 360,
                              overflowY: 'auto',
                            }}
                          >
                            {fail.map(key => {
                              const [id, workId] = key.split(',');

                              const card = _.find(cards, {
                                id,
                                workId,
                              });

                              return card ? (
                                <div className="textPrimary Font15 mBottom3">{`${card.entityName}: ${card.title || _l('未命名')}`}</div>
                              ) : null;
                            })}
                          </div>
                        </div>
                      </div>
                    )}
                  </Fragment>
                )
              )}
            </div>
          ),
          noFooter: true,
          onCancel: callBack,
        });
      });
  };
  handleSave = item => {
    const { list } = this.state;
    const countData = _.isEmpty(this.props.countData) ? this.state.countData : this.props.countData;
    const { waitingWrite, waitingApproval, waitingDispose, myProcessCount } = countData;
    const newList = list.filter(n => n.workId !== item.workId);
    this.setState({
      list: newList,
    });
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

    this.updateCountData({
      ...countData,
      ...param,
      waitingDispose: waitingDispose - 1,
      myProcessCount: myProcessCount - 1,
    });
  };
  renderHeader = () => {
    const countData = _.isEmpty(this.props.countData) ? this.state.countData : this.props.countData;
    const { waitingApproval, waitingWrite, waitingExamine, mySponsor } = countData;
    const { stateTab, filter, archivedItem } = this.state;
    return (
      <div className="myProcessheader card">
        <div className="valignWrapper flex title">
          <Icon icon="task_alt" />
          <span className="bold">{_l('流程待办')}</span>
        </div>
        <div className="statesTab">
          <div
            className={cx('item bold ellipsis', {
              active: stateTab === TABS.WAITING_APPROVE,
            })}
            onClick={() => {
              this.setState({
                approveCards: [],
              });
              this.handleChangeTab(TABS.WAITING_APPROVE);
            }}
          >
            <span>{_l('审批')}</span>
            {waitingApproval > 0 ? <span className="processCount darkRed">{waitingApproval}</span> : null}
          </div>
          <div
            className={cx('item bold ellipsis', {
              active: stateTab === TABS.WAITING_FILL,
            })}
            onClick={() => {
              this.handleChangeTab(TABS.WAITING_FILL);
            }}
          >
            <span>{_l('填写')}</span>
            {waitingWrite > 0 ? <span className="processCount darkRed">{waitingWrite}</span> : null}
          </div>
          <div
            className={cx('item bold ellipsis', {
              active: stateTab === TABS.WAITING_EXAMINE,
            })}
            onClick={() => {
              this.handleChangeTab(TABS.WAITING_EXAMINE);
            }}
          >
            <span>{_l('抄送')}</span>
            {waitingExamine > 0 ? <span className="processCount red">{waitingExamine}</span> : null}
          </div>
          <div
            className={cx('item bold ellipsis', {
              active: stateTab === TABS.MY_SPONSOR,
            })}
            onClick={() => {
              this.handleChangeTab(TABS.MY_SPONSOR);
            }}
          >
            <span>{_l('发起')}</span>
            {mySponsor > 0 ? <span className="processCount">{mySponsor}</span> : null}
          </div>
          <div className="cuttingLine" />
          <div
            className={cx('item bold ellipsis', {
              active: stateTab === TABS.COMPLETE,
            })}
            onClick={() => {
              this.handleChangeTab(TABS.COMPLETE);
            }}
          >
            <span>{_l('已完成')}</span>
          </div>
        </div>
        <div className="flex close">
          <ArchivedList
            type={1}
            archivedItem={archivedItem}
            showSelectItem={false}
            onChange={archivedItem => {
              this.setState(
                {
                  archivedItem,
                  isMore: true,
                  pageIndex: 1,
                  loading: false,
                  list: [],
                  filter: { ...filter, startDate: archivedItem.start, endDate: archivedItem.end },
                },
                this.getTodoList,
              );
              getTodoCount({
                archivedId: archivedItem.id,
              }).then(countData => {
                this.updateCountData(countData);
              });
            }}
            customRender={() => {
              return (
                <Tooltip title={_l('查看历史待办消息')} placement="bottom">
                  <div className="mRight15">
                    <div
                      className={cx(
                        'flexRow valignWrapper pointer hoverColorPrimary',
                        _.isEmpty(archivedItem) ? 'textSecondary' : 'colorPrimary',
                      )}
                    >
                      <Icon icon="article" className="Font24" />
                      <div className="Font14 mLeft5 nowrap">{_l('历史待办')}</div>
                    </div>
                  </div>
                </Tooltip>
              );
            }}
          />
          <TodoEntrust />
          {location.href.indexOf('myprocess') === -1 ? (
            <Fragment>
              <Tooltip title={_l('新页面打开')} placement="bottom">
                <span className="mRight10">
                  <Icon
                    icon="launch"
                    className="pointer Font22 textSecondary hoverColorPrimary"
                    onClick={() => {
                      if (_.includes([TABS.COMPLETE], stateTab) && filter) {
                        let secondType;
                        SECOND_TABS[stateTab].forEach((item, index) => {
                          if (item.value.type === filter.type) {
                            secondType = index + 1;
                          }
                        });
                        window.open(pathCompletion(`/myprocess/${stateTab}/${secondType}`));
                      } else {
                        window.open(pathCompletion(`/myprocess/${stateTab}`));
                      }
                    }}
                  />
                </span>
              </Tooltip>
              <Tooltip title={_l('关闭')} placement="bottom">
                <span>
                  <Icon
                    icon="close"
                    className="pointer Font26 textSecondary hoverColorPrimary"
                    onClick={this.props.onCancel}
                  />
                </span>
              </Tooltip>
            </Fragment>
          ) : null}
        </div>
      </div>
    );
  };

  renderWithoutData() {
    return (
      <div className="withoutData">
        <div className="icnoWrapper">
          <Icon icon="ic-line" />
        </div>
        <span>
          {this.state.visible
            ? _l('暂无搜索结果')
            : this.state.stateTab === TABS.MY_SPONSOR
              ? _l('暂无流程')
              : _l('没有待办')}
        </span>
      </div>
    );
  }

  renderFilter() {
    const { stateTab, visible, filter, list } = this.state;
    const approveCards = this.getApproveCards();
    const { approveLoading, rejectLoading } = this.state;
    const countData = _.isEmpty(this.props.countData) ? this.state.countData : this.props.countData;
    const { waitingApproval } = countData;

    const renderFilterTrigger = () => {
      return (
        <FilterTrigger
          visible={visible}
          filter={filter}
          handleOpen={() =>
            this.setState({
              visible: true,
            })
          }
          handleClear={() => {
            this.setState({
              isResetFilter: true,
            });
          }}
        />
      );
    };

    const renderSort = () => {
      return (
        <Sort
          isAsc={filter?.isAsc}
          handleChange={value => {
            this.setState(
              {
                pageIndex: 1,
                isMore: true,
                loading: false,
                list: [],
                filter: { ...filter, isAsc: value },
              },
              this.getTodoList,
            );
          }}
        />
      );
    };

    if ([TABS.WAITING_APPROVE, TABS.WAITING_FILL].includes(stateTab)) {
      const isApprove = TABS.WAITING_APPROVE === stateTab;
      const { passVisible, rejectVisible } = this.state;
      const allowApproveList = getValidApproveCards(list, list);
      const rejectList = approveCards.filter(c => '5' in (_.get(c, 'flowNode.btnMap') || {}));
      return (
        <div
          className={cx('filterWrapper', {
            hide: !list.length,
          })}
        >
          <div className="valignWrapper flex">
            {renderFilterTrigger()}
            {renderSort()}
          </div>
          {isApprove && (
            <div className="valignWrapper Font14">
              <div className="valignWrapper mTop2">
                <Checkbox
                  checked={allowApproveList.length && allowApproveList.length === approveCards.length}
                  disabled={!allowApproveList.length}
                  onChange={e => {
                    const { checked } = e.target;

                    if (checked) {
                      if (allowApproveList.length) {
                        alert(_l('全选%0条可批量审批的记录', allowApproveList.length));
                        this.setState({
                          approveCards: allowApproveList,
                        });
                      } else {
                        alert(_l('没有允许批量审批的记录，请打开记录逐条审批'), 3);
                      }
                    } else {
                      this.setState({
                        approveCards: [],
                      });
                    }
                  }}
                />
                <div className="valignWrapper mLeft5 mRight5">
                  {_l('全选')}
                  {approveCards.length
                    ? _l('（已选择%0/%1条）', approveCards.length, list.length)
                    : list.length !== waitingApproval && _l('（已加载%0条）', list.length)}
                </div>
              </div>
              <Popover
                classNames={{ root: 'myProcessApproveOverlay' }}
                styles={{
                  root: {
                    width: 320,
                    maxWidth: 320,
                  },
                }}
                align={{
                  offset: [40, -5],
                }}
                placement="bottomRight"
                arrow={{ pointAtCenter: true }}
                trigger={['click']}
                color="var(--color-background-card)"
                content={
                  <div className="pAll10 flexColumn">
                    <span className="textPrimary Font15">{_l('您将通过选择的%0个审批事项', approveCards.length)}</span>
                    <div
                      className="flexRow mTop10"
                      style={{
                        justifyContent: 'flex-end',
                      }}
                    >
                      <Button
                        type="link"
                        size="small"
                        onClick={() => {
                          $('.passApprove').click();
                        }}
                      >
                        {_l('取消')}
                      </Button>
                      <Button
                        type="success"
                        size="small"
                        onClick={() => {
                          if (_.isEmpty(approveCards)) {
                            alert(_l('请先勾选需要处理的审批'), 3);
                            return;
                          }

                          this.hanndleApprove(4, 'auth.passTypeList');
                          $('.passApprove').click();
                        }}
                      >
                        {_l('同意')}
                      </Button>
                    </div>
                  </div>
                }
                open={passVisible}
                onOpenChange={passVisible => {
                  if (approveLoading || rejectLoading) return;

                  if (_.isEmpty(approveCards)) {
                    alert(_l('请先勾选需要处理的审批'), 2);
                  } else {
                    this.setState({
                      passVisible,
                    });
                  }
                }}
              >
                <div
                  className={cx('passApprove bold pointer', {
                    active: passVisible,
                    all: approveCards.length,
                  })}
                >
                  {approveLoading ? _l('处理中...') : _l('同意')}
                </div>
              </Popover>
              <div
                className={cx('rejectApprove bold pointer', {
                  active: rejectVisible,
                  select: rejectList.length,
                  all: approveCards.length && rejectList.length === approveCards.length,
                })}
                onClick={() => {
                  if (approveLoading || rejectLoading) return;

                  if (_.isEmpty(approveCards)) {
                    alert(_l('请先勾选需要处理的审批'), 2);
                  } else if (_.isEmpty(rejectList)) {
                    alert(_l('没有可拒绝的审批事项'), 2);
                  } else {
                    this.setState({
                      rejectVisible: true,
                    });
                  }
                }}
              >
                {rejectLoading ? _l('处理中...') : _l('拒绝')}
                {!(approveCards.length && rejectList.length === approveCards.length) &&
                  !!rejectList.length &&
                  rejectList.length}
              </div>
            </div>
          )}
        </div>
      );
    }

    if (stateTab === TABS.WAITING_EXAMINE) {
      const { allReadLoading } = this.state;
      return (
        <div
          className={cx('filterWrapper', {
            hide: !list.length,
          })}
        >
          <div className="valignWrapper w100">
            <div className="valignWrapper flex">
              {renderFilterTrigger()}
              {renderSort()}
            </div>
            <div className="pointer allRead" onClick={this.handleAllRead}>
              <Icon icon="done_all" />
              <span className="Font13 mLeft5">{allReadLoading ? _l('处理中...') : _l('全部已读')}</span>
            </div>
          </div>
        </div>
      );
    }

    if (stateTab === TABS.MY_SPONSOR) {
      return (
        <div
          className={cx('filterWrapper', {
            hide: !list.length,
          })}
        >
          {renderFilterTrigger()}
          {renderSort()}
        </div>
      );
    }

    if (stateTab === TABS.COMPLETE) {
      const { filter, doneTypeCount } = this.state;
      return (
        <Fragment>
          <div className="filterWrapper">
            {renderFilterTrigger()}
            <FilterNav
              data={SECOND_TABS[TABS.COMPLETE]}
              doneTypeCount={doneTypeCount}
              checked={filter}
              onChange={value => {
                const { filter } = this.state;
                this.setState(
                  {
                    pageIndex: 1,
                    isMore: true,
                    loading: false,
                    list: [],
                    filter: { ...filter, ...value },
                  },
                  this.getTodoList,
                );
              }}
            />
            {renderSort()}
          </div>
        </Fragment>
      );
    }
    return undefined;
  }

  renderSignatureDialog() {
    const { approveType, encryptType } = this.state;
    const type = approveType || encryptType;
    const batchType = type === 4 ? 'auth.passTypeList' : 'auth.overruleTypeList';
    const selected = this.getApproveCards();
    const approveCards = type === 4 ? selected : selected.filter(c => '5' in (_.get(c, 'flowNode.btnMap') || {}));
    const signatureApproveCards = approveCards.filter(card => (_.get(card.flowNode, batchType) || []).includes(1));
    const encryptCard = approveCards.filter(card => _.get(card.flowNode, 'encrypt'));
    return (
      <Dialog
        visible
        width={650}
        title={type === 4 ? _l('通过审批') : _l('否决审批')}
        onOk={() => {
          if (signatureApproveCards.length && this.signature.checkContentIsEmpty()) {
            alert(_l('请填写签名'), 2);
            return;
          }

          const submitFun = () => {
            if (signatureApproveCards.length) {
              this.signature.saveSignature(signature => {
                this.handleBatchApprove(signature, this.state.approveType);
                this.setState({
                  approveType: null,
                  encryptType: null,
                });
              });
            } else {
              this.handleBatchApprove(null, this.state.encryptType);
              this.setState({
                approveType: null,
                encryptType: null,
              });
            }
          };

          if (encryptCard.length) {
            if (!this.password || !this.password.trim()) {
              alert(_l('请输入密码'), 3);
              return;
            }

            verifyPassword({
              password: this.password,
              closeImageValidation: true,
              success: submitFun,
            });
          } else {
            submitFun();
          }
        }}
        onCancel={() => {
          this.setState({
            approveType: null,
            encryptType: null,
          });
          this.password = undefined;
        }}
      >
        <div className="textSecondary Font14 mBottom10">
          {_l('其中')}
          {!!signatureApproveCards.length && _l('%0个事项需要签名', signatureApproveCards.length)}
          {!!(signatureApproveCards.length && encryptCard.length) && '，'}
          {!!encryptCard.length && _l('%0个事项需要验证登录密码', encryptCard.length)}
        </div>
        {!!signatureApproveCards.length && (
          <Fragment>
            <div className="mBottom5">{_l('签名')}</div>
            <Signature
              showUploadFromMobile
              ref={signature => {
                this.signature = signature;
              }}
            />
            <div className="mTop20 BorderBottom borderSecondary" />
          </Fragment>
        )}
        {encryptType && (
          <div className="mTop20">
            <VerifyPasswordInput
              showSubTitle={false}
              isRequired={true}
              allowNoVerify={false}
              onChange={({ password }) => {
                if (password !== undefined) this.password = password;
              }}
            />
          </div>
        )}
      </Dialog>
    );
  }

  renderRejectDialog() {
    const { filter, stateTab } = this.state;
    const approveCards = this.getApproveCards();
    const rejectCards = approveCards.filter(c => '5' in (_.get(c, 'flowNode.btnMap') || {}));
    const noRejectCards = approveCards.filter(c => !('5' in (_.get(c, 'flowNode.btnMap') || {})));
    return (
      <Dialog
        visible
        width={860}
        title={_l('有%0个可拒绝的审批事项', rejectCards.length)}
        onOk={() => {
          this.hanndleApprove(5, 'auth.overruleTypeList');
          this.setState({
            rejectVisible: false,
          });
        }}
        okText={_l('拒绝')}
        buttonType="danger"
        onCancel={() =>
          this.setState({
            rejectVisible: false,
          })
        }
      >
        <div className="mTop10" />
        {rejectCards.map(item => (
          <Card
            key={item.workId}
            item={item}
            type={filter ? filter.type : null}
            stateTab={stateTab}
            showApproveChecked={false}
            onClick={() => {
              this.setState({
                selectCard: item,
              });
            }}
          />
        ))}
        {!!noRejectCards.length && (
          <Fragment>
            <div className="mBottom10 textSecondary">
              {_l('不能否决事项')} {noRejectCards.length}
            </div>
            {noRejectCards.map(item => (
              <Card
                key={item.workId}
                item={item}
                type={filter ? filter.type : null}
                stateTab={stateTab}
                showApproveChecked={false}
                onClick={() => {
                  this.setState({
                    selectCard: item,
                  });
                }}
              />
            ))}
          </Fragment>
        )}
      </Dialog>
    );
  }

  renderContent() {
    const { list, stateTab, loading, filter } = this.state;
    const approveCards = this.getApproveCards();

    if (!loading && _.isEmpty(list)) {
      return <div className="content">{this.renderWithoutData()}</div>;
    }

    return (
      <ScrollView onScrollEnd={this.handleScroll} className="flex">
        <div className="content">
          {list.map(item => (
            <Card
              key={item.workId}
              item={item}
              type={filter ? filter.type : null}
              stateTab={stateTab}
              approveChecked={
                !_.isEmpty(
                  _.find(approveCards, {
                    workId: item.workId,
                  }),
                )
              }
              onAlreadyRead={this.handleAlreadyRead}
              onClick={() => {
                this.setState({
                  selectCard: item,
                });
              }}
              onAddApproveRecord={item => {
                this.setState(({ approveCards, list }) => ({
                  approveCards: getValidApproveCards(approveCards.concat(item), list),
                }));
              }}
              onRemoveApproveRecord={(workId: string) => {
                const { approveCards } = this.state;
                this.setState({
                  approveCards: approveCards.filter(item => item.workId !== workId),
                });
              }}
            />
          ))}
          {loading ? (
            <div className="pTop5 pBottom10">
              <LoadDiv size="middle" />
            </div>
          ) : null}
        </div>
      </ScrollView>
    );
  }

  override render() {
    const {
      stateTab,
      selectCard,
      param,
      visible,
      filter,
      isLoading,
      isResetFilter,
      approveType,
      encryptType,
      rejectVisible,
      archivedItem,
    } = this.state;
    return (
      <div className="myProcessWrapper">
        {this.renderHeader()}
        <div className={cx('filterContentWrapper', visible ? 'filterContentExtend' : 'filterContentClose')}>
          <FilterConTent
            isResetFilter={isResetFilter}
            param={param}
            stateTab={stateTab}
            visible={visible}
            archivedItem={archivedItem}
            onChangeArchivedItem={data => {
              this.setState(
                {
                  pageIndex: 1,
                  isMore: true,
                  loading: false,
                  list: [],
                  archivedItem: { ...archivedItem, start: data.startDate, end: data.endDate },
                  filter: { ...filter, ...data },
                },
                this.getTodoList,
              );
            }}
            handleChangeVisible={() =>
              this.setState({
                visible: false,
              })
            }
            onChange={data => {
              const isSampleFilter = [TABS.MY_SPONSOR, TABS.WAITING_EXAMINE].includes(stateTab);
              this.setState(
                {
                  pageIndex: 1,
                  isMore: true,
                  loading: false,
                  isResetFilter: false,
                  list: [],
                  approveCards: [],
                  filter: isSampleFilter ? data : { ...filter, ...data },
                },
                this.getTodoList,
              );
            }}
            ref={el => {
              this.filterEl = el;
            }}
          />
          {isLoading ? (
            <div className="flexColumn loadoingWrapper pTop100">
              <LoadDiv size="big" />
            </div>
          ) : (
            <div className="flexColumn">
              {!_.isEmpty(archivedItem) && (
                <div className="mTop20 pLeft10 pRight10">
                  <ArchivedList
                    type={1}
                    archivedItem={archivedItem}
                    onChange={archivedItem => {
                      this.setState(
                        {
                          archivedItem,
                          isMore: true,
                          pageIndex: 1,
                          loading: false,
                          list: [],
                          filter: { ...filter, startDate: archivedItem.start, endDate: archivedItem.end },
                        },
                        this.getTodoList,
                      );
                      getTodoCount().then(countData => {
                        this.updateCountData(countData);
                      });
                    }}
                    customRender={() => <Fragment />}
                  />
                </div>
              )}
              {this.renderFilter()}
              {this.renderContent()}
            </div>
          )}
        </div>
        {selectCard ? (
          <Suspense fallback={null}>
            <LoadableExecDialog
              id={selectCard.id}
              workId={selectCard.workId}
              onClose={() => {
                this.setState({
                  selectCard: null,
                });
              }}
              onRead={() => {
                if (stateTab === TABS.WAITING_EXAMINE) {
                  this.handleRead(this.state.selectCard);
                }
              }}
              onSave={() => {
                if ([TABS.WAITING_APPROVE, TABS.WAITING_FILL].includes(stateTab)) {
                  alert(_l('操作成功'));
                  this.handleSave(this.state.selectCard);
                }
              }}
              onError={() => {
                if ([TABS.WAITING_APPROVE, TABS.WAITING_FILL].includes(stateTab)) {
                  this.handleSave(this.state.selectCard);
                }

                if (stateTab === TABS.MY_SPONSOR || stateTab === TABS.COMPLETE) {
                  const { list } = this.state;
                  const newList = list.filter(n => n.workId !== selectCard.workId);
                  this.setState({
                    list: newList,
                  });

                  if (stateTab === TABS.MY_SPONSOR) {
                    const countData = _.isEmpty(this.props.countData) ? this.state.countData : this.props.countData;
                    const { mySponsor } = countData;
                    this.updateCountData({ ...countData, mySponsor: mySponsor - 1 });
                  }
                }

                this.setState({
                  selectCard: null,
                });
              }}
            />
          </Suspense>
        ) : null}
        {(approveType || encryptType) && this.renderSignatureDialog()}
        {rejectVisible && this.renderRejectDialog()}
      </div>
    );
  }
}
