import type { AddressBookRequest, AddressBookSearchResult } from 'src/api/addressBookTypes';
import React, { Component } from 'react';
import { shallowEqual } from 'react-redux';
import { Skeleton } from 'antd';
import cx from 'classnames';
import _ from 'lodash';
import { Checkbox, ScrollView } from 'ming-ui';
import ClickAway from 'ming-ui/components/ClickAway';
import CommonAjax from 'src/api/addressBook';
import homeAppAjax from 'src/api/homeApp';
import smartSearchCtrl from 'src/api/smartSearch';
import { VersionProductType } from 'src/utils/enum';
import { getCurrentProject, getFeatureStatus } from 'src/utils/project';
import AppList from '../components/AppList';
import FilterPosition from '../components/FilterPosition';
import GlobalSearchEmpty from '../components/GlobalSearchEmpty';
import List from '../components/List';
import OrgSelect from '../components/OrgSelect';
import UserList from '../components/UserList';
import { getCurrentProjectId, RequestSequenceGuard } from '../utils';
import './GlobalSearchAllContent.less';

const ClickAwayable = ClickAway;
export default class GlobalSearchAllContent extends Component<any, any> {
  private leftSeq = new RequestSequenceGuard();
  private appSeq = new RequestSequenceGuard();
  private recordSeq = new RequestSequenceGuard();
  private rightSeq = new RequestSequenceGuard();
  private filterCountSeq = new RequestSequenceGuard();
  private unmounted = false;
  declare leftAjax: ApiResult | null | undefined;
  declare rightAjax: AddressBookRequest<AddressBookSearchResult> | undefined;

  constructor(props: ApiPayload) {
    super(props);
    const appId = _.get(this.props, 'match.params.appId');
    this.state = {
      leftLoading: true,
      rightLoading: true,
      searchKeyword: '',
      result: false,
      rightResult: false,
      searchScope: appId ? localStorage.getItem('GLOBAL_SEARCH_SCOPE_MING') || 'record' : 'all',
      loadAppData: false,
      appData: undefined,
      recordData: undefined,
      isApp: Boolean(appId),
      appProjectId: getCurrentProjectId(),
      recordProjectId: getCurrentProjectId(),
      highlightType: '',
      onlyTitle: true,
      appInfo: undefined,
      filterCount: undefined,
    };
  }

  override componentDidMount() {
    this.requestDebounce(this.props['searchKeyword']);
    this.getFilterCount();

    if (_.get(this.props, 'match.params.appId')) {
      this.getAppDetail();
    }
  }

  override componentDidUpdate(prevProps: { searchKeyword: ApiPayload; }) {
    if (!shallowEqual(prevProps, this.props)) {
      if (this.props['searchKeyword'] !== prevProps.searchKeyword) {
        const { searchKeyword } = this.props;
        this.invalidateSearch();
        if (!searchKeyword) {
          this.requestDebounce.cancel();
          this.setState({
            searchKeyword: '',
            leftLoading: false,
            rightLoading: false,
            loadAppData: false,
            result: false,
            rightResult: false,
            appData: undefined,
            recordData: undefined,
          });
          return;
        }
        this.setState({ leftLoading: true, rightLoading: true, loadAppData: true });
        this.requestDebounce(searchKeyword);
      }
    }
  }

  getFilterCount = () => {
    const { recordProjectId } = this.state;
    const proObj = getCurrentProject(recordProjectId, true);

    if (!recordProjectId || getFeatureStatus(recordProjectId, VersionProductType.globalSearch) !== '1' || proObj.licenseType === 2) {
      this.setState({ filterCount: 0 });
      return;
    }

    const seq = this.filterCountSeq.next();
    smartSearchCtrl
      .getFilterCount({
        projectId: recordProjectId,
      })
      .then(res => {
        if (this.unmounted || !this.filterCountSeq.isLatest(seq)) return;
        this.setState({
          filterCount: res,
        });
      });
  };

  getAppDetail = () => {
    const appId = _.get(this.props, 'match.params.appId');
    if (!appId) return;
    homeAppAjax.getApp({ appId }).then(res => {
      if (this.unmounted) return;
      this.setState({ appInfo: res });
    });
  };

  getNextSection = (section: string) => {
    const { appData, recordData, result } = this.state;

    if (!section) {
      return appData.total !== 0
        ? 'appData'
        : recordData.total !== 0
          ? 'recordData'
          : result.length !== 0
            ? 'result'
            : null;
    } else if (section === 'appData') {
      return recordData.total !== 0 ? 'recordData' : result.length !== 0 ? 'result' : null;
    } else if (section === 'recordData') {
      return result.length !== 0 ? 'result' : null;
    } else {
      return null;
    }
  };

  requestDebounce = _.debounce(searchKeyword => {
    if (!searchKeyword || searchKeyword !== this.props['searchKeyword'] || this.unmounted) return;

    this.setState(
      {
        leftLoading: true,
        searchKeyword,
        loadAppData: true,
        rightLoading: true,
      },
      () => {
        if (searchKeyword !== this.props['searchKeyword'] || this.unmounted) return;
        this.request();
        this.getAllAddressbookByKeywords();
        this.getAppData();
      },
    );
  }, 200);

  request() {
    const { searchKeyword, searchScope } = this.state;

    if (searchScope === 'record') {
      this.leftSeq.invalidate();
      this.setState({ leftLoading: false });
      return;
    }

    if (this.leftAjax) {
      this.leftAjax.abort();
    }

    const seq = this.leftSeq.next();
    this.leftAjax = smartSearchCtrl.searchByTypes({
      keywords: searchKeyword,
      searchTypes: ['post', 'task', 'kcnode'],
    });

    this.leftAjax.then(
      data => {
        if (this.unmounted || !this.leftSeq.isLatest(seq)) return;
        this.leftAjax = null;
        this.setState({
          leftLoading: false,
          result: data && data.length > 0 ? data : [],
        });
      },
      () => {
        if (this.unmounted || !this.leftSeq.isLatest(seq)) return;
        this.leftAjax = null;
        this.setState({
          leftLoading: false,
          result: [],
        });
      },
    );
  }

  async getAppData(options = {}) {
    const { searchScope, searchKeyword, appProjectId, recordProjectId, onlyTitle, appInfo } = this.state;
    const { type = undefined } = options as { type?: number };

    if (md.global.Account.projects.length === 0) {
      this.appSeq.invalidate();
      this.recordSeq.invalidate();
      this.setState({ loadAppData: false });
      return;
    }

    const param: Record<string, any> = {
      keywords: searchKeyword,
      searchType: type || 0,
      searchRange: searchScope === 'all' ? 2 : 1,
      pageIndex: 1,
      pageSize: 5,
      projectId: getCurrentProjectId(),
      sort: 0,
      onlyTitle: onlyTitle,
      bombLayer: true,
    };

    if (type === 7) {
      param['projectId'] = appProjectId;
    } else if (type === 8) {
      param['projectId'] = recordProjectId;
    }

    if (searchScope === 'record') {
      param['appId'] = _.get(this.props, 'match.params.appId') || '';

      if (appInfo && appInfo.projectId) {
        param['projectId'] = appInfo.projectId;
      }
    }

    const proObj = getCurrentProject(param['projectId'], true);

    if (
      type === 8 &&
      (getFeatureStatus(recordProjectId, VersionProductType.globalSearch) === '2' || proObj.licenseType === 2)
    ) {
      this.recordSeq.invalidate();
      this.setState({ loadAppData: false, recordData: { list: [], resultCode: 3 } });
      return;
    }

    const appSeq = !type || type === 7 ? this.appSeq.next() : null;
    const recordSeq = !type || type === 8 ? this.recordSeq.next() : null;

    smartSearchCtrl.searchApp(param).then(
      res => {
        if (this.unmounted) return;
        if (!type) {
          const appFresh = appSeq !== null && this.appSeq.isLatest(appSeq);
          const recordFresh = recordSeq !== null && this.recordSeq.isLatest(recordSeq);
          if (!appFresh && !recordFresh) return;

          const nextState: Record<string, any> = {};
          if (appFresh) {
            nextState['appData'] = res.apps || {};
          }
          if (recordFresh) {
            nextState['recordData'] = { ...res.rows, resultCode: proObj.licenseType === 2 ? 3 : res.resultCode };
          }
          if (appFresh && recordFresh) {
            nextState['loadAppData'] = false;
          }
          this.setState(nextState);
        } else if (type === 7) {
          if (appSeq === null || !this.appSeq.isLatest(appSeq)) return;
          this.setState({ appData: res.apps, loadAppData: false });
        } else {
          if (recordSeq === null || !this.recordSeq.isLatest(recordSeq)) return;
          this.setState({ recordData: { ...res.rows, resultCode: res.resultCode }, loadAppData: false });
        }
      },
      () => {
        if (this.unmounted) return;
        const stillLatest =
          (!type &&
            appSeq !== null &&
            recordSeq !== null &&
            this.appSeq.isLatest(appSeq) &&
            this.recordSeq.isLatest(recordSeq)) ||
          (type === 7 && appSeq !== null && this.appSeq.isLatest(appSeq)) ||
          (type === 8 && recordSeq !== null && this.recordSeq.isLatest(recordSeq));
        if (!stillLatest) return;
        this.setState({ loadAppData: false });
      },
    );
  }

  getStart = (type = '') => {
    const { appData, recordData, result } = this.state;

    let startType = '';

    if (appData && recordData && (appData.list.length !== 0 || recordData.list.length !== 0)) {
      startType = appData.list.length !== 0 ? 'app' : recordData.list.length !== 0 ? 'record' : '';
    } else if (result) {
      const _data = result.filter((l: { count: number; type: string; }) => l.count !== 0 && ['user', 'group'].indexOf(l.type) < 0);

      if (_data.length === 0) return false;

      startType = _data[0].type;
    } else {
      return false;
    }

    return type === startType;
  };

  onStartBetween = (type: string) => {
    const { recordData, result } = this.state;

    let _list = result.filter((l: { type: string; }) => ['user', 'group'].indexOf(l.type) < 0);

    let startType = '';

    if (type === 'app') {
      startType = recordData.list.length !== 0 ? 'record' : _list[0].type;
    } else if (type === 'record') {
      startType = _list[0] ? _list[0].type : '';
    } else {
      let obj = _list.find((_l: ApiPayload, index: number) => index !== 0 && _list[index - 1].type === type);
      startType = obj ? obj.type : '';
    }

    this.setState({ highlightType: startType });
  };

  getAllAddressbookByKeywords() {
    const { searchKeyword } = this.state;

    this.rightAjax && this.rightAjax.abort();
    const requestSeq = this.rightSeq.next();
    this.rightAjax = CommonAjax.getAllChatAddressbookByKeywords({
      keywords: searchKeyword,
    });
    this.rightAjax.then(
      result => {
        if (this.unmounted || !this.rightSeq.isLatest(requestSeq) || searchKeyword !== this.state['searchKeyword']) {
          return;
        }
        this.setState({
          rightLoading: false,
          rightResult: result,
        });
      },
      () => {
        if (this.unmounted || !this.rightSeq.isLatest(requestSeq)) return;
        this.setState({
          rightLoading: false,
          rightResult: {},
        });
      },
    );
  }

  invalidateSearch() {
    this.leftSeq.invalidate();
    this.appSeq.invalidate();
    this.recordSeq.invalidate();
    this.rightSeq.invalidate();
    this.leftAjax?.abort();
    this.rightAjax?.abort();
    this.leftAjax = null;
    this.rightAjax = undefined;
  }

  override componentWillUnmount() {
    this.unmounted = true;
    this.requestDebounce.cancel();
    this.filterCountSeq.invalidate();
    this.invalidateSearch();
  }

  renderRightContent() {
    const { rightLoading, rightResult, searchKeyword } = this.state;

    if (rightLoading) {
      return (
        <div className="searchContent loading pLeft20 pRight20 mTop20">
          <Skeleton
            className="mBottom13 userListSkeleton"
            loading={true}
            active={true}
            round={true}
            title={{ width: '78px' }}
            paragraph={false}
          />
          {[0, 1, 2, 3].map((_item, index) => (
            <Skeleton
              key={index}
              className="mBottom14"
              loading={true}
              active={true}
              round={true}
              avatar={{ size: 32 }}
              title={false}
              paragraph={{ rows: 1, width: '100%' }}
            />
          ))}
        </div>
      );
    }

    const { groups: rawGroups, accounts: rawAccounts } = rightResult;
    const groups = rawGroups ?? { list: [] };
    const accounts = rawAccounts ?? { list: [] };

    if ((accounts.list ?? []).length || (groups.list ?? []).length) {
      return (
        <ScrollView className="globalSearchAllContentUserListCon">
          <UserList
            searchKeyword={searchKeyword}
            data={accounts}
            type={0}
            needTitle={accounts.allCount !== 0}
            showHr={true}
            closeDialog={this.props['onClose']}
            needShowMore={false}
          />
          <UserList
            searchKeyword={searchKeyword}
            data={groups}
            type={1}
            needTitle={groups.allCount !== 0}
            closeDialog={this.props['onClose']}
            needShowMore={false}
          />
        </ScrollView>
      );
    }

    return <div className="nodata">{_l('暂无联系人与群组搜索结果')}</div>;
  }

  renderAppContent() {
    const {
      leftLoading,
      loadAppData,
      result,
      appData,
      recordData,
      searchKeyword,
      recordProjectId,
      appProjectId,
      searchScope,
      isApp,
      highlightType,
      onlyTitle,
      filterCount,
    } = this.state;
    const { allowSuperSearch } = getCurrentProject(appProjectId);

    if (leftLoading || loadAppData) {
      return (
        <div className="searchContent loading searchContentText">
          <Skeleton
            className="mBottom18 userListSkeleton mTop20"
            active={true}
            loading={true}
            round={true}
            title={{ width: '78px' }}
            paragraph={false}
          />
          {[0, 1, 2, 3].map((_item, index) => (
            <Skeleton
              key={index}
              className="mBottom20"
              loading={true}
              active={true}
              round={true}
              avatar={{ size: 32 }}
              title={false}
              paragraph={{ rows: 2, width: ['253px', '100%'] }}
            />
          ))}
        </div>
      );
    }

    let content: React.JSX.Element | null = null;

    if (
      (!appData || appData.total === 0) &&
      (!recordData || recordData.total === 0) &&
      (searchScope === 'record' || !result || result.length === 0)
    ) {
      content = <GlobalSearchEmpty />;
    }

    return (
      <React.Fragment>
        {appData && (
          <AppList
            currentProjectId={appProjectId}
            title={searchScope === 'record' ? _l('应用项') : undefined}
            isApp={isApp}
            data={appData}
            dataKey={'app'}
            searchKeyword={searchKeyword}
            currentProjectName={_.get(_.find(md.global.Account.projects, { projectId: appProjectId }), 'companyName')}
            needTitle={true}
            needShowMore={true}
            disableLegacyKeyNav={this.props['disableLegacyKeyNav']}
            start={highlightType ? highlightType === 'app' : this.getStart('app')}
            onStartBetween={() => this.onStartBetween('app')}
            extendButtons={
              searchScope === 'all'
                ? [
                    <OrgSelect
                      key={'0'}
                      style={{ marginLeft: '18px' }}
                      currentProjectId={appProjectId}
                      needAll={false}
                      onChange={(projectId: string) =>
                        this.setState({ appProjectId: projectId, loadAppData: true }, () =>
                          this.getAppData({ type: 7 }),
                        )
                      }
                    />,
                  ]
                : null
            }
          />
        )}

        {isApp && searchScope === 'record' && !allowSuperSearch ? null : (
          <AppList
            data={recordData}
            dataKey={'record'}
            currentProjectId={recordProjectId}
            searchKeyword={searchKeyword}
            currentProjectName={_.get(_.find(md.global.Account.projects, { projectId: recordProjectId }), 'companyName')}
            needTitle={true}
            viewAll={true}
            explore={recordData && recordData.resultCode === 4}
            resultCode={recordData && recordData.resultCode}
            disableLegacyKeyNav={this.props['disableLegacyKeyNav']}
            start={highlightType ? highlightType === 'record' : this.getStart('record')}
            onStartBetween={() => this.onStartBetween('record')}
            appId={searchScope === 'record' ? _.get(this.props, 'match.params.appId') : ''}
            viewName={searchScope !== 'record'}
            closeDialog={this.props['onClose']}
            extendButtons={
              searchScope === 'all'
                ? [
                    <OrgSelect
                      key={'0'}
                      style={{ marginLeft: '18px' }}
                      currentProjectId={recordProjectId}
                      needAll={false}
                      onChange={(projectId: string) =>
                        this.setState({ recordProjectId: projectId, loadAppData: true }, () => {
                          this.getAppData({ type: 8 });
                          this.getFilterCount();
                        })
                      }
                    />,
                    <div key={'1'} className="mLeftAuto valignWrapper">
                      <FilterPosition
                        className="mRight20"
                        projectId={recordProjectId}
                        count={filterCount}
                        update={() => this.getAppData({ type: 8 })}
                        onChangeCount={count =>
                          this.setState({
                            filterCount: count,
                          })
                        }
                      />
                      <Checkbox
                        text={_l('只搜索记录标题')}
                        className="textTertiary"
                        checked={onlyTitle}
                        onClick={() => {
                          this.setState({ onlyTitle: !onlyTitle, loadAppData: true }, () =>
                            this.getAppData({ type: 8 }),
                          );
                        }}
                      />
                    </div>,
                  ]
                : [
                    <div key={'0'} className="mLeftAuto valignWrapper">
                      <FilterPosition
                        className="mRight20"
                        projectId={recordProjectId}
                        count={filterCount}
                        update={() => this.getAppData({ type: 8 })}
                        onChangeCount={count =>
                          this.setState({
                            filterCount: count,
                          })
                        }
                      />
                      <Checkbox
                        text={_l('只搜索记录标题')}
                        className="textTertiary"
                        checked={onlyTitle}
                        onClick={() => {
                          this.setState({ onlyTitle: !onlyTitle, loadAppData: true }, () =>
                            this.getAppData({ type: 8 }),
                          );
                        }}
                      />
                    </div>,
                  ]
            }
            update={() => {
              this.getFilterCount();
              this.getAppData({ type: 8 });
            }}
          />
        )}
        {content}
      </React.Fragment>
    );
  }

  renderLeftContent() {
    const { result, leftLoading, searchKeyword, loadAppData, highlightType } = this.state;

    if (leftLoading || loadAppData) {
      return null;
    }

    if (result.length === 0) {
      return null;
    }

    return (result || []).map((item: { type: string; data?: ApiPayload }) => {
      return (
        <List
          key={`globalSearchAllList-${item.type}`}
          searchKeyword={searchKeyword}
          data={item}
          dataKey={item.type}
          needTitle={true}
          viewAll={true}
          closeDialog={this.props['onClose']}
          disableLegacyKeyNav={this.props['disableLegacyKeyNav']}
          start={highlightType ? highlightType === item.type : this.getStart(item.type)}
          onStartBetween={() => this.onStartBetween(item.type)}
        />
      );
    });
  }

  searchScopeChange = (type: string) => {
    const { searchScope } = this.state;

    if (type === searchScope) return;

    if (type === 'all') {
      this.setState(
        {
          leftLoading: true,
          rightLoading: true,
        },
        () => {
          this.request();
          this.getAllAddressbookByKeywords();
        },
      );
    }

    this.setState(
      { searchScope: type, appProjectId: getCurrentProjectId(), recordProjectId: getCurrentProjectId() },
      () => {
        this.getAppData();
        this.getFilterCount();
      },
    );
    safeLocalStorageSetItem('GLOBAL_SEARCH_SCOPE_MING', type);
  };

  override render() {
    const { searchScope, isApp } = this.state;
    return (
      <ClickAwayable id="GlobalSearchAllContentDiv" onClickAwayExceptions={['#GlobalSearch']}>
        <div className="globalSearchAllContent">
          <div className="leftCon">
            {isApp && (
              <div className="searchScope">
                <span
                  className={cx({ current: searchScope === 'record' })}
                  onClick={() => this.searchScopeChange('record')}
                >
                  {_l('本应用')}
                </span>
                <span className={cx({ current: searchScope === 'all' })} onClick={() => this.searchScopeChange('all')}>
                  {_l('全部')}
                </span>
              </div>
            )}
            {this.renderAppContent()}
            {searchScope === 'all' && this.renderLeftContent()}
          </div>
          <div className="rightCon">{this.renderRightContent()}</div>
        </div>
      </ClickAwayable>
    );
  }
}
