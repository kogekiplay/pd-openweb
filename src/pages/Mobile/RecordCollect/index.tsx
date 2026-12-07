import { Component } from 'react';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon, LoadDiv, SvgIcon } from 'ming-ui';
import favoriteAjax from 'src/api/favorite';
import { RecordInfoModal } from 'mobile/Record';
import { addBehaviorLog } from 'src/utils/project';
import Back from '../components/Back';
import SearchResultEmpty from '../components/SearchResultEmpty';
import SearchWrap from './SearchWrap';

type FavoriteRecord = { appId: string; appName: string; favoriteId: string; title: string; worksheetId: string; rowId: string; [field: string]: any };

const Wrap = styled.div`
  height: 100%;
  display: flex;
  flex-direction: column;
  background: var(--color-background-secondary);
  .recordList {
    overflow-y: auto;
    background: var(--color-background-primary);
    .recordItem {
      height: 48px;
      align-items: center;
      padding: 0 15px;
      &:last-child {
        .recordTitle {
          border: none !important;
        }
      }
    }
    .recordIconWrap {
      width: 28px;
      height: 28px;
      border-radius: var(--radius-sm);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .recordTitle {
      min-width: 0;
      height: 100%;
      line-height: 48px;
      border-bottom: 1px solid var(--color-border-secondary);
    }
  }
`;

// 记录收藏
export default class RecordCollect extends Component<any, any> {
  constructor(props: { match?: { params?: { projectId?: string } } }) {
    super(props);
    this.state = {
      loading: false,
      collectRecords: [],
      searchRecords: [],
      collectRecord: {},
      apps: [],
    };
  }

  override componentDidMount() {
    this.getData();
  }

  getData = () => {
    const { projectId } = _.get(this.props, 'match.params') || {};
    if (!projectId) return;

    this.setState({ loading: true });

    favoriteAjax
      .getAllFavorites({ projectId, isRefresh: 1 })
      .then(res => {
        const apps = res.reduce((arr: { appId: string; appName: string }[], item: FavoriteRecord) => {
          if (!arr.some(v => v.appId === item.appId)) {
            arr.push(item);
          }

          return arr;
        }, []);
        this.setState({ collectRecords: res, loading: false, apps });
      })
      .catch(() => {
        this.setState({ collectRecords: [], loading: false });
      });
  };

  handleSearchList = ({ appId, searchValue }: { appId?: string | undefined; searchValue?: string | undefined }) => {
    const { collectRecords } = this.state;

    this.setState({ loading: true });

    let searchRecords = _.clone(collectRecords);
    const searchVal = (searchValue || '').trim();

    if (appId) {
      searchRecords = _.filter(collectRecords, item => item.appId === appId);
    }

    if (searchVal) {
      searchRecords = searchRecords.filter((item: FavoriteRecord) => new RegExp(searchVal.toUpperCase()).test(item.title));
    }

    this.setState({ selectAppId: appId, searchValue: searchVal, searchRecords, loading: false });
  };

  override render() {
    const { projectId } = _.get(this.props, 'match.params') || {};
    const { collectRecords, loading, selectAppId, searchRecords, collectRecord, searchValue, apps } = this.state;
    let list = (selectAppId && selectAppId !== 'all') || searchValue ? searchRecords : collectRecords;

    return (
      <Wrap>
        <SearchWrap
          projectId={projectId}
          apps={apps}
          selectAppId={selectAppId}
          handleSearchList={this.handleSearchList}
        />
        <div className="recordList flex">
          {loading ? (
            <LoadDiv />
          ) : (selectAppId || searchValue) && _.isEmpty(list) ? (
            <SearchResultEmpty />
          ) : (
            list.map((item: FavoriteRecord) => {
              const { favoriteId, title, appIcon, appColor, appIconUrl, worksheetId, rowId } = item;
              return (
                <div
                  key={favoriteId}
                  className="recordItem flexRow pRight0"
                  onClick={() => {
                    addBehaviorLog('worksheetRecord', worksheetId, { rowId });
                    this.setState({ collectRecord: item });
                  }}
                >
                  <div className="recordIconWrap mRight15" style={{ backgroundColor: appColor }}>
                    {appIconUrl ? (
                      <SvgIcon url={appIconUrl} fill="var(--color-white)" size={18} />
                    ) : (
                      <Icon icon={appIcon} className="Font18" />
                    )}
                  </div>
                  <div className="recordTitle flex pRight12 Font15 ellipsis">
                    {title}
                    {/* <div className="Font13 textTertiary mLeft20">{createTimeSpan(createTime)}</div> */}
                  </div>
                </div>
              );
            })
          )}
        </div>

        <RecordInfoModal
          className="full"
          visible={!!collectRecord.rowId}
          appId={collectRecord.appId}
          worksheetId={collectRecord.worksheetId}
          viewId={collectRecord.viewId}
          rowId={collectRecord.rowId}
          onClose={() => this.setState({ collectRecord: {} })}
          refreshCollectRecordList={this.getData}
        />

        <Back
          icon="home"
          onClick={() => {
            window.mobileNavigateTo('/mobile/dashboard');
          }}
        />
      </Wrap>
    );
  }
}
