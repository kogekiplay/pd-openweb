import { Component, Fragment } from 'react';
import { SpinLoading } from 'antd-mobile';
import _ from 'lodash';
import sheetApi from 'src/api/worksheet';
import CustomRecordCard from 'mobile/RecordList/RecordCard';
import { formatValuesOfOriginConditions } from 'src/pages/worksheet/common/WorkSheetFilter/util';
import { getRequest, pathCompletion } from 'src/utils/common';
import { WithoutSearchRows } from '../RecordList/SheetRows';
import './index.less';
import type { FormControl, RecordRow } from 'src/utils/controlTypes';

const pageSize = 20;

type QueryValue = ReturnType<typeof getRequest>[string] | undefined;
type SearchScope = {
  appId: string;
  worksheetId: string;
  viewId: string;
  filterId: QueryValue;
  keyWords: QueryValue;
  searchId: QueryValue;
};

function getFilterControls(searchId: QueryValue, keyWords: QueryValue) {
  return searchId && keyWords
    ? [
        {
          spliceType: 1,
          isGroup: true,
          groupFilters: [
            {
              controlId: searchId,
              dataType: 2,
              spliceType: 1,
              filterType: 2,
              dynamicSource: [],
              values: [keyWords],
            },
          ],
        },
      ]
    : [];
}

class Search extends Component<any, any> {
  private searchKey = '';
  private requestVersion = 0;
  private rowsPending = false;

  constructor(props: Search['props']) {
    super(props);
    this.state = {
      sheetInfo: null,
      rows: [],
      filterControls: [],
      isMore: true,
      loading: true,
      requestError: false,
      pageIndex: 1,
    };
  }
  override componentDidMount() {
    void this.loadSearch();
  }

  override componentDidUpdate() {
    if (this.searchKey !== this.getSearchKey()) void this.loadSearch();
  }

  override componentWillUnmount() {
    this.requestVersion++;
  }

  getSearchScope = (): SearchScope => {
    const { appId, worksheetId, viewId } = this.props['match'].params;
    const { filterId, keyWords, searchId } = getRequest();
    return { appId, worksheetId, viewId, filterId, keyWords, searchId };
  };

  getSearchKey = () => JSON.stringify(this.getSearchScope());

  isCurrentRequest = (version: number, key: string) => version === this.requestVersion && key === this.getSearchKey();

  loadSearch = async () => {
    const scope = this.getSearchScope();
    const key = JSON.stringify(scope);
    const version = ++this.requestVersion;
    this.searchKey = key;
    this.rowsPending = false;
    this.setState({
      sheetInfo: null,
      rows: [],
      filterControls: [],
      isMore: true,
      loading: true,
      requestError: false,
      pageIndex: 1,
    });

    try {
      const [sheet, filterData] = await Promise.all([
        sheetApi.getWorksheetInfo({
          appId: scope.appId,
          worksheetId: scope.worksheetId,
          getTemplate: true,
          getViews: true,
        }),
        scope.filterId ? sheetApi.getWorksheetFilterById({ filterId: scope.filterId }) : undefined,
      ]);
      if (!this.isCurrentRequest(version, key)) return;
      if (!sheet) {
        this.setState({ loading: false, requestError: true });
        return;
      }
      this.setState(
        {
          sheetInfo: sheet,
          filterControls: formatValuesOfOriginConditions(filterData?.items || []),
        },
        () => {
          if (this.isCurrentRequest(version, key)) void this.requestFilterRows();
        },
      );
    } catch {
      if (this.isCurrentRequest(version, key)) this.setState({ loading: false, requestError: true });
    }
  };

  requestFilterRows = async () => {
    const { pageIndex, filterControls, sheetInfo } = this.state;
    const scope = this.getSearchScope();
    const key = JSON.stringify(scope);
    if (this.rowsPending || !sheetInfo || key !== this.searchKey) return;

    const version = ++this.requestVersion;
    this.rowsPending = true;
    const { keyWords, searchId } = scope;
    const controls: FormControl[] = _.get(sheetInfo, ['template', 'controls']) || [];

    this.setState({ loading: true, requestError: false });

    const searchControl = _.find(controls, { controlId: searchId });
    let searchFilter = null;

    if (searchControl) {
      searchFilter = getFilterControls(searchId, keyWords);
    }

    try {
      let { data } = await sheetApi.getFilterRows({
        appId: scope.appId,
        worksheetId: scope.worksheetId,
        searchType: 1,
        pageSize,
        pageIndex,
        status: 1,
        viewId: scope.viewId,
        keyWords: searchId ? undefined : keyWords,
        filterControls: searchFilter ? filterControls.concat(searchFilter) : filterControls,
        langType: window.shareState?.shareId ? getCurrentLangCode() : undefined,
      });
      if (!this.isCurrentRequest(version, key)) return;

      data = _.some(data, item => !item['rowid'])
        ? _.reduce(
            data,
            (result, item) => {
              return result.concat(item['rows'] || []);
            },
            [],
          ).map(v => JSON.parse(v))
        : data;
      const { rows } = this.state;
      const newRows: RecordRow[] = rows.concat(data);

      if (newRows.length === 1) {
        const url = `/mobile/record/${scope.appId}/${scope.worksheetId}/${scope.viewId}/${newRows[0]!.rowid}`;

        if (window.isMingDaoApp) {
          location.href = pathCompletion(url);
        } else {
          window.mobileNavigateTo(url, true);
        }
      }

      if (this.isCurrentRequest(version, key)) {
        this.setState({ rows: newRows, isMore: data!.length === pageSize, pageIndex: pageIndex + 1, loading: false });
      }
    } catch {
      if (this.isCurrentRequest(version, key)) this.setState({ loading: false, requestError: true });
    } finally {
      if (version === this.requestVersion) this.rowsPending = false;
    }
  };

  retrySearch = () => (this.state['sheetInfo'] ? this.requestFilterRows() : this.loadSearch());

  handleEndReached = (event: { target: EventTarget | null }) => {
    const target = event.target as HTMLElement;
    const { loading, isMore, requestError } = this.state;
    const isEnd = target.scrollHeight - target.scrollTop <= target.clientHeight;

    if (isEnd && !loading && !requestError && isMore) {
      this.requestFilterRows();
    }
  };
  renderRow = (item: RecordRow) => {
    const { match } = this.props;
    const { params } = match;
    const { sheetInfo } = this.state;
    const { views } = sheetInfo;
    const view = _.find(views, { viewId: params.viewId });

    const worksheetControls: FormControl[] = sheetInfo.template.controls.filter((item: FormControl) => {
      if (item.attribute === 1) {
        return true;
      }

      return _.isEmpty(view) ? true : !view.controls.includes(item.controlId);
    });

    return (
      <CustomRecordCard
        from="search"
        className="mLeft8 mRight8"
        key={item.rowid}
        data={item}
        view={view}
        projectId={sheetInfo.projectId}
        controls={worksheetControls}
        allowAdd={sheetInfo.allowAdd}
        onClick={() => {
          const url = `/mobile/record/${params.appId}/${params.worksheetId}/${params.viewId}/${item.rowid}`;

          if (window.isMingDaoApp) {
            location.href = pathCompletion(url);
          } else {
            window.mobileNavigateTo(url);
          }
        }}
      />
    );
  };
  override render() {
    const { loading, isMore, rows, requestError } = this.state;
    return (
      <div className="searchRecordWrapper flexColumn h100">
        {loading && _.isEmpty(rows) ? (
          <div className="flexRow justifyContentCenter alignItemsCenter h100">
            <SpinLoading color="primary" />
          </div>
        ) : (
          <Fragment>
            {rows.length ? (
              <Fragment>
                <div
                  className="searchSheetRowsWrapper h100 pTop10"
                  style={{
                    paddingBottom: 'calc(16px + env(safe-area-inset-bottom, 0px))',
                    paddingLeft: 'env(safe-area-inset-left, 0px)',
                    paddingRight: 'env(safe-area-inset-right, 0px)',
                  }}
                  onScroll={this.handleEndReached}
                >
                  {rows.map((row: RecordRow) => this.renderRow(row))}
                </div>
                {isMore && (
                  <div className="flexRow alignItemsCenter justifyContentCenter">
                    {loading ? <SpinLoading color="primary" /> : null}
                  </div>
                )}
              </Fragment>
            ) : !requestError ? (
              <div className="h100">
                <WithoutSearchRows text={_l('没有搜索结果')} />
              </div>
            ) : null}
            {requestError && (
              <div className="flexRow justifyContentCenter alignItemsCenter pAll20" role="alert">
                <span className="mRight10">{_l('加载失败，请重试')}</span>
                <button type="button" className="Hand colorPrimary" onClick={this.retrySearch}>
                  {_l('重试')}
                </button>
              </div>
            )}
          </Fragment>
        )}
      </div>
    );
  }
}

export default Search;
