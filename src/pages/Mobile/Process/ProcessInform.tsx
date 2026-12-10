import { Component, Fragment } from 'react';
import { Tabs } from 'antd-mobile';
import cx from 'classnames';
import _ from 'lodash';
import { Icon, LoadDiv, ScrollView } from 'ming-ui';
import instanceVersion from 'src/pages/workflow/api/instanceVersion';
import workflowPushSoket from 'mobile/components/socket/workflowPushSoket';
import ProcessRecordInfo from 'mobile/ProcessRecord';
import { getTodoCount } from 'src/pages/workflow/MyProcess/Entry';
import Back from '../components/Back';
import Card from './Card';
import { processInformTabs } from './enum';
import Filter from './Filter';
import Sort from './Sort';
import { formatQueryParam } from './utils';
import './index.less';

type InformItem = { workId: string; id: string; title: string } & Record<string, ApiPayload>;

export default class ProcessInform extends Component<any, any> {
  declare request: ApiResult | undefined;

  constructor(props: { match: { params: { tab?: string } } } & Record<string, ApiPayload>) {
    super(props);
    const { tab } = props.match.params;
    this.state = {
      pageIndex: 1,
      pageSize: 30,
      list: [],
      loading: false,
      loadError: false,
      isMore: true,
      currentTab: _.find(processInformTabs, { id: tab }) ? tab : processInformTabs[0]!.id,
      searchValue: '',
      countData: {},
      previewRecord: {},
      sortVisible: false,
      sortParam: {},
      filterVisible: false,
      queryParam: {},
    };
  }
  private releaseWorkflowPush: (() => void) | undefined;
  private listRequestSeq = 0;
  private isUnmounted = false;

  override componentDidMount() {
    this.isUnmounted = false;
    this.getTodoList();
    this.getTodoCount();
    this.releaseWorkflowPush = workflowPushSoket();
  }

  override componentWillUnmount() {
    this.isUnmounted = true;
    this.invalidateListRequest();
    this.releaseWorkflowPush?.();
  }

  private invalidateListRequest() {
    this.listRequestSeq += 1;
    const request = this.request;
    this.request = undefined;
    request?.abort();
  }

  private resetAndReloadList(nextState: Record<string, ApiPayload>) {
    this.invalidateListRequest();
    this.setState({ loading: false, loadError: false, pageIndex: 1, isMore: true, list: [], ...nextState }, () =>
      this.getTodoList(),
    );
  }

  getTodoList() {
    const param: { complete?: boolean; keyword?: string } = {};
    const { loading, isMore, currentTab, searchValue, sortParam, queryParam } = this.state;

    if (this.isUnmounted || this.request || loading || !isMore) {
      return;
    }

    const requestSeq = ++this.listRequestSeq;
    this.setState({ loading: true, loadError: false });

    if (currentTab !== 'all') {
      param.complete = currentTab === 'already';
    }

    if (searchValue) {
      param.keyword = searchValue;
    }

    const { pageIndex, pageSize } = this.state;
    const request = instanceVersion.getTodoList({
      pageSize,
      pageIndex,
      type: 5,
      ...param,
      ...sortParam,
      ...formatQueryParam(queryParam),
    });

    this.request = request;
    const isCurrent = () => !this.isUnmounted && this.listRequestSeq === requestSeq && this.request === request;
    request.then(
      result => {
        if (!isCurrent()) return;
        this.request = undefined;
        const items: InformItem[] = Array.isArray(result) ? result : [];
        this.setState((state: { list: InformItem[] }) => ({
          list: pageIndex === 1 ? items : state.list.concat(items),
          loading: false,
          pageIndex: pageIndex + 1,
          isMore: items.length === pageSize,
        }));
      },
      () => {
        if (!isCurrent()) return;
        this.request = undefined;
        this.setState({ loading: false, loadError: true });
      },
    );
  }
  getTodoCount() {
    getTodoCount().then(
      countData => {
        if (this.isUnmounted) return;
        this.setState({
          countData,
        });
      },
      () => {},
    );
  }
  handleClearQuery = () => {
    this.setState({ queryParam: {}, sortParam: {} });
  };
  handleChangeCompleteTab = (id: string) => {
    this.resetAndReloadList({ currentTab: id });
  };
  handleScrollEnd = () => {
    this.getTodoList();
  };

  handleRead = (item: InformItem) => {
    const { list, visible, countData } = this.state;
    const { waitingExamine } = countData;
    const newList = list.filter((n: InformItem) => n.workId !== item.workId);
    this.setState({
      list: newList,
      visible: newList.length ? visible : false,
      countData: { ...countData, waitingExamine: waitingExamine - 1 },
    });
  };

  renderInput() {
    const { searchValue, sortVisible, filterVisible, currentTab, queryParam, sortParam } = this.state;
    return (
      <div className="searchWrapper flexRow">
        <div className="inputWrap valignWrapper flex">
          <Icon icon="search" className="textTertiary Font20 pointer" />
          <input
            name="processProcessInform"
            autoComplete="off"
            value={searchValue}
            type="text"
            placeholder={_l('搜索记录名称')}
            onChange={e => {
              this.setState({
                searchValue: e.target.value,
              });
            }}
            onKeyDown={event => {
              event.which === 13 && this.handleChangeCompleteTab(currentTab);
            }}
          />
          {searchValue && (
            <Icon
              icon="close"
              className="textSecondary Font20 pointer"
              style={{
                width: 36,
                height: 36,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
              onClick={() => {
                this.resetAndReloadList({ searchValue: '' });
              }}
            />
          )}
        </div>
        {['unread', 'already'].includes(currentTab) && (
          <Fragment>
            <div className="sortWrap" onClick={() => this.setState({ sortVisible: true })}>
              <Icon
                icon="import_export"
                className={cx('Font20 textTertiary', { active: _.isBoolean(sortParam.isAsc) })}
              />
            </div>
            <div className="filterWrap" onClick={() => this.setState({ filterVisible: true })}>
              <Icon
                icon="filter"
                className={cx('Font20 textTertiary', { active: !_.isEmpty(_.omitBy(queryParam, _.isNil)) })}
              />
            </div>
          </Fragment>
        )}
        <Sort
          visible={sortVisible}
          onClose={() => this.setState({ sortVisible: false })}
          sort={sortParam}
          onSort={data => {
            this.resetAndReloadList({ sortParam: data });
          }}
        />
        <Filter
          tab={currentTab}
          todoListFilterParam={{
            type: 5,
            complete: currentTab === 'already',
          }}
          visible={filterVisible}
          onClose={() => this.setState({ filterVisible: false })}
          query={queryParam}
          onQuery={(data: Parameters<typeof formatQueryParam>[0]) => {
            this.resetAndReloadList({ queryParam: data });
          }}
        />
      </div>
    );
  }
  renderWithoutData() {
    return (
      <div className="withoutData">
        <div className="icnoWrapper">
          <Icon icon="ic-line" />
        </div>
        <span>{_l('暂无内容')}</span>
      </div>
    );
  }
  renderContent() {
    const { list, loading, loadError, pageIndex, filter, currentTab, countData } = this.state;
    return (
      <ScrollView className="flex" onScrollEnd={this.handleScrollEnd}>
        {currentTab === 'unread' && countData.waitingExamine && !!list.length ? (
          <div className="valignWrapper w100 pTop15 pBottom15 pRight15 pLeft15 Height50">
            <div className="flex Font15 bold">{_l('%0个待查看', countData.waitingExamine)}</div>
            <div className="pointer" onClick={this.handleAllRead}>
              <Icon icon="done_all" className="Font18 textSecondary" />
              <span className="Font15 mLeft5 textSecondary bold">{_l('全部已读')}</span>
            </div>
          </div>
        ) : (
          ''
        )}
        {list.map((item: InformItem) => (
          <div className="pLeft10 pRight10" key={item.workId}>
            <Card
              item={item}
              type={filter ? filter.type : null}
              currentTab={currentTab}
              renderBodyTitle={() => {
                return item.title;
              }}
              onClick={() => {
                this.setState({
                  previewRecord: { instanceId: item.id, workId: item.workId },
                });
                if (currentTab === 'unread') {
                  this.handleRead(item);
                }
              }}
            />
          </div>
        ))}
        {loading && (
          <div className={cx({ withoutData: pageIndex == 1 })}>
            <LoadDiv size="middle" />
          </div>
        )}
        {loadError && (
          <button type="button" onClick={this.handleScrollEnd}>
            {_l('加载失败，点击重试')}
          </button>
        )}
        {!loading && !loadError && _.isEmpty(list) && this.renderWithoutData()}
      </ScrollView>
    );
  }

  handleAllRead = () => {
    const { filter } = this.state;
    const param = { type: 5 };

    if (filter) {
      Object.assign(param, filter);
    }

    instanceVersion.batch(param).then(
      result => {
        if (result && !this.isUnmounted) {
          alert(_l('操作成功'));
          this.setState({
            list: [],
            isMore: false,
            isResetFilter: true,
            visible: false,
          });
          this.getTodoCount();
        }
      },
      () => {},
    );
  };

  override render() {
    const { currentTab, countData, previewRecord } = this.state;
    return (
      <div className="processContent flexColumn h100">
        <div className="flex flexColumn overflowHidden">
          <div className="processTabs mBottom10 z-depth-1">
            <Tabs
              className="md-adm-tabs"
              activeLineMode="fixed"
              activeKey={currentTab}
              onChange={id => {
                this.handleClearQuery();
                this.handleChangeCompleteTab(id);
              }}
            >
              {processInformTabs.map(tab => (
                <Tabs.Tab
                  title={
                    <span>
                      {tab.name}{' '}
                      {tab.id === 'unread' && countData.waitingExamine ? `(${countData.waitingExamine})` : null}
                    </span>
                  }
                  key={tab.id}
                />
              ))}
            </Tabs>
          </div>
          <Back
            className="low"
            onClick={() => {
              history.back();
            }}
          />
          {this.renderInput()}
          {this.renderContent()}
          <ProcessRecordInfo
            isModal
            className="full"
            visible={!_.isEmpty(previewRecord)}
            instanceId={previewRecord.instanceId}
            workId={previewRecord.workId}
            onClose={() => {
              this.setState({
                previewRecord: {},
              });
            }}
            onSave={() => {
              alert(_l('操作成功'));
            }}
          />
        </div>
      </div>
    );
  }
}
