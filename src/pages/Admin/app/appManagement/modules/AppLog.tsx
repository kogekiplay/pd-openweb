import React, { Fragment } from 'react';
import { shallowEqual } from 'react-redux';
import Trigger from '@rc-component/trigger';
import cx from 'classnames';
import _ from 'lodash';
import filterXSS from 'xss';
import { Icon, LoadDiv, ScrollView } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import ajaxRequest from 'src/api/appManagement';
import DatePickerFilter from 'src/pages/Admin/common/datePickerFilter';
import createLinksForMessage from 'src/utils/createLinksForMessage';
import Config from '../../../config';
import './index.less';

const optionTypeData = [
  { label: _l('所有类型'), type: 0 },
  { label: _l('导入'), type: 6 },
  { label: _l('导出'), type: 5 },
  { label: _l('开启'), type: 2 },
  { label: _l('关闭'), type: 3 },
  { label: _l('创建'), type: 1 },
  { label: _l('删除'), type: 4 },
  { label: _l('恢复'), type: 8 },
];

const optionTypeIcon: Record<number, string> = {
  1: 'icon-add1',
  2: 'icon-ic_toggle_on',
  3: 'icon-ic_toggle_off',
  4: 'icon-trash',
  5: 'icon-cloud_download',
  6: 'icon-reply1',
  8: 'icon-restart',
};

type AppLogRow = {
  appItem: { type: number | string; name: string };
  message: string;
  operator: import('src/utils/messageLinkTypes').MessageUserMention;
  handleType: keyof typeof optionTypeIcon;
  createTime: string;
  appNames: string[];
};

export default class AppLog extends React.Component<any, any> {
  declare postList: ApiResult | undefined;
  declare search: HTMLInputElement | null | undefined;

  constructor(props: Record<string, ApiPayload>) {
    super(props);
    this.state = {
      activeTab: 'logs',
      list: [],
      visible: false,
      datePickerVisible: false,
      searchVisible: false,
      viewVisible: false,
      handleType: 0,
      handleTypeLabel: _l('所有类型'),
      start: '',
      end: '',
      keyword: '',
      pageIndex: 1,
      loading: false,
      isMore: true,
      expendList: [],
      passwordDialogVisible: null,
    };
  }

  override componentDidMount() {
    this.getList();
  }

  override componentDidUpdate(prevProps: Readonly<typeof this.props>) {
    if (!shallowEqual(prevProps, this.props)) {
      if ((this.props as { visible?: boolean }).visible) {
        this.updateState({
          activeTab: 'logs',
          keyword: '',
          start: '',
          end: '',
          handleType: 0,
          handleTypeLabel: _l('所有类型'),
          expendList: [],
        });
      }
    }
  }

  override componentWillUnmount() {
    this.searchDataList.cancel();
    this.searchByKeyword.cancel();
    const request = this.postList;
    this.postList = undefined;
    request?.abort();
  }

  getList() {
    const { keyword, pageIndex, list, loading, isMore, handleType, activeTab, start, end } = this.state;

    // 加载更多
    if (pageIndex > 1 && ((loading && isMore) || !isMore)) {
      return;
    }

    this.setState({ loading: true });

    if (this.postList) {
      this.postList.abort();
    }

    const request: ApiResult = ajaxRequest.getLogs({
      projectId: Config.projectId,
      pageIndex,
      pageSize: 30,
      keyword,
      start,
      end,
      handleType,
    });
    this.postList = request;
    request.then(
      res => {
        if (this.postList !== request) return;
        this.postList = undefined;
        this.setState({
          list: pageIndex === 1 ? res[activeTab] : list.concat(res[activeTab]),
          isMore: res[activeTab] && res[activeTab].length === 30,
          pageIndex: pageIndex + 1,
          loading: false,
        });
      },
      () => {
        if (this.postList !== request) return;
        this.postList = undefined;
        this.setState({ loading: false });
      },
    );
  }

  searchDataList = _.throttle(() => {
    this.getList();
  }, 200);

  searchByKeyword = _.throttle((keyword: string) => this.updateState({ keyword }), 500);

  updateState = (obj: Record<string, unknown>) => {
    this.setState({ list: null, pageIndex: 1, ...obj }, this.searchDataList);
  };

  renderSearchBar(isLog: boolean) {
    const { handleTypeLabel, visible, datePickerVisible, start, end, searchVisible, keyword } = this.state;
    return (
      <div className={cx('searchBarContainer', searchVisible ? 'extand' : 'close')}>
        <div className="searchBaseBox">
          {isLog ? (
            <Trigger
              popupVisible={visible}
              onPopupVisibleChange={visible => this.setState({ visible: visible })}
              action={['click']}
              popup={() => {
                return (
                  <ul className="optionPanelTrigger">
                    {optionTypeData.map(item => {
                      return (
                        <li
                          key={item.type}
                          onClick={() => {
                            this.updateState({
                              handleType: item.type,
                              handleTypeLabel: item.label,
                              visible: false,
                            });
                          }}
                        >
                          {item.label}
                        </li>
                      );
                    })}
                  </ul>
                );
              }}
              popupAlign={{ points: ['tl', 'tl'] }}
            >
              <div className="optionItem Hand hoverColorPrimaryLight Width90">
                <span>{handleTypeLabel}</span>
                <span className="icon-expand_more mLeft8 textTertiary"></span>
              </div>
            </Trigger>
          ) : (
            <span className="textTertiary">{_l('导出的应用文件有效期为30天，请尽快下载')}</span>
          )}

          <div className="optionItem">
            {isLog && (
              <Trigger
                popupVisible={datePickerVisible}
                onPopupVisibleChange={visible => this.setState({ datePickerVisible: visible })}
                action={['click']}
                popupAlign={{ points: ['tr', 'bl'], offset: [20, 5] }}
                popup={
                  <DatePickerFilter
                    updateData={(data: { startDate: string; endDate: string }) => {
                      this.updateState({
                        datePickerVisible: false,
                        start: data.startDate,
                        end: data.endDate,
                      });
                    }}
                  />
                }
              >
                <Tooltip placement="top" title={_l('按日期筛选')}>
                  <span className="Font18 textTertiary hoverColorPrimaryLight icon-event Hand"></span>
                </Tooltip>
              </Trigger>
            )}
            {start && isLog ? (
              <div className="dateRange">
                {_l('%0 ~ %1', start, end)}
                <span className="icon-close" onClick={() => this.updateState({ start: '', end: '' })}></span>
              </div>
            ) : null}

            <Tooltip placement="top" title={_l('搜索')}>
              <span
                className="mLeft24 Font18 hoverColorPrimaryLight textTertiary icon-search Hand"
                onClick={() => this.setState({ searchVisible: true }, () => this.search!.focus())}
              ></span>
            </Tooltip>
          </div>
        </div>

        <div className="workflowSearchWrap">
          <input
            name="appLog"
            autoComplete="off"
            type="text"
            className="borderColorPrimary"
            value={keyword}
            ref={con => {
              this.search = con;
            }}
            placeholder={_l('搜索应用名称/操作者')}
            onChange={e => this.searchByKeyword(e.target.value)}
          />
          <Icon icon="search" className="search textTertiary Font16" />
          <Icon
            icon="close"
            onClick={() => {
              this.searchByKeyword.cancel();
              this.updateState({ keyword: '', searchVisible: false });
            }}
            className="close pointer"
          />
        </div>
      </div>
    );
  }

  getAppNames(names: string[] = []) {
    return names.join('、');
  }

  renderList() {
    const { list, loading } = this.state;
    if (list === null) return undefined;

    if (!list.length) {
      return (
        <div className="manageListNull flex flexColumn">
          <div className="iconWrap">
            <span className="icon icon-assignment" />
          </div>
          <div className="emptyExplain">{_l('暂无日志信息')}</div>
        </div>
      );
    }

    return (
      <ScrollView className="flex flexColumn" onScrollEnd={this.searchDataList}>
        {this.renderLog()}
        {loading && <LoadDiv className="mTop15" />}
      </ScrollView>
    );
  }

  renderLog() {
    const { list } = this.state;
    return (
      <Fragment>
        {list.map((item: AppLogRow, index: number) => {
          const isAppItem = !!item.appItem;
          const message = createLinksForMessage({
            message: item.message,
            rUserList: [item.operator],
          });
          return (
            <div key={index} className="appLogListItem">
              <div className="appLogListItemTop textTertiary">
                <span className="flexCenter">
                  <span className={cx('Font15 mRight10 mBottom2', optionTypeIcon[item.handleType])}></span>
                  <span dangerouslySetInnerHTML={{ __html: filterXSS(message) }}></span>
                  {isAppItem && (
                    <span className="mLeft4 WordBreak">
                      {String(item.appItem.type) === '0'
                        ? _l('工作表 %0', item.appItem.name)
                        : _l('自定义页面 %0', item.appItem.name)}
                    </span>
                  )}
                </span>
                <span>{item.createTime}</span>
              </div>
              <div className="appLogListItemBottom mTop5">
                {isAppItem && <span className="textTertiary mRight8">{_l('所属应用')}</span>}
                {this.getAppNames(item.appNames)}
              </div>
            </div>
          );
        })}
      </Fragment>
    );
  }

  override render() {
    const { activeTab, pageIndex, loading } = this.state;
    const isLog = activeTab === 'logs';
    return (
      <div className="appLogContainer">
        <div className="appLogContent">
          {this.renderSearchBar(isLog)}
          {pageIndex === 1 && loading ? (
            <LoadDiv className="mTop15" />
          ) : (
            (this.renderList as (isLog: boolean) => React.ReactNode)(isLog)
          )}
        </div>
      </div>
    );
  }
}
