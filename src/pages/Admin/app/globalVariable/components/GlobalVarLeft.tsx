import { useCallback, useEffect, useState } from 'react';
import { useSetState } from 'react-use';
import cx from 'classnames';
import _ from 'lodash';
import { Icon, LoadDiv, ScrollView, Support, SvgIcon } from 'ming-ui';
import appManagementApi from 'src/api/appManagement';
import SearchInput from 'src/pages/AppHomepage/AppCenter/components/SearchInput';
import '../index.less';

type VariableApp = {
  appId?: string | undefined;
  appName?: string | undefined;
  iconColor?: string | undefined;
  iconUrl?: string | undefined;
};
type GlobalVarLeftProps = {
  projectId?: string | undefined;
  activeItem?: string | undefined;
  onSelect: (id: string) => void;
};

export default function GlobalVarLeft(props: GlobalVarLeftProps) {
  const { projectId, activeItem, onSelect } = props;
  const [appList, setAppList] = useState<VariableApp[]>([]);
  const [fetchState, setFetchState] = useSetState({
    pageIndex: 1,
    loading: true,
    noMore: false,
    keyWords: '',
  });

  const { loading, pageIndex, keyWords } = fetchState;
  useEffect(() => {
    if (!loading) return undefined;

    let current = true;
    appManagementApi
      .getAppsByProject({
        projectId,
        status: '',
        order: 3,
        pageSize: 50,
        pageIndex,
        keyword: keyWords,
      })
      .then(
        ({ apps = [] }) => {
          if (!current) return;

          setAppList(previous => (pageIndex > 1 ? previous.concat(apps) : apps));
          setFetchState({ loading: false, noMore: apps.length < 50 });
        },
        () => {
          if (current) setFetchState({ loading: false });
        },
      );
    return () => {
      current = false;
    };
  }, [projectId, loading, pageIndex, keyWords, setFetchState]);

  const onSearch = useCallback(
    _.debounce(value => {
      setFetchState({ loading: true, pageIndex: 1, keyWords: value });
    }, 500),
    [setFetchState],
  );
  useEffect(() => () => onSearch.cancel(), [onSearch]);

  const onScrollEnd = () => {
    if (!fetchState.noMore && !fetchState.loading) {
      setFetchState({ loading: true, pageIndex: fetchState.pageIndex + 1 });
    }
  };

  return (
    <div className="globalVarLeft">
      <div className="leftTitle">
        <div className="Bold Font17">{_l('全局变量')}</div>
        <Support text={_l('帮助')} type={2} href="https://help.mingdao.com/workflow/node-update-global-variables" />
      </div>
      <div className={cx('listItem', { isActive: activeItem === 'project' })} onClick={() => onSelect('project')}>
        <Icon icon="business" />
        {_l('组织')}
      </div>
      <SearchInput className="searchCon mLeft18" placeholder={_l('搜索应用')} onChange={onSearch} />
      <div className="textTertiary mBottom8 pLeft30">{_l('按应用')}</div>
      <ScrollView className="flex" onScrollEnd={onScrollEnd}>
        {fetchState.pageIndex === 1 && fetchState.loading ? (
          <LoadDiv className="mTop10" />
        ) : (
          <div>
            {!appList.length ? (
              <div className="mTop10 pLeft30 textTertiary">
                {fetchState.keyWords ? _l('暂无搜索结果') : _l('暂无应用')}
              </div>
            ) : (
              appList.map((app, index) => {
                return (
                  <div
                    key={index}
                    className={cx('listItem', { isActive: activeItem === app.appId })}
                    onClick={() => onSelect(app.appId!)}
                  >
                    <div className="appIcon" style={{ background: app.iconColor }}>
                      <SvgIcon url={app.iconUrl} fill="var(--color-white)" size={12} />
                    </div>
                    <span className="overflow_ellipsis" title={app.appName}>
                      {app.appName}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        )}
      </ScrollView>
      {fetchState.pageIndex > 1 && fetchState.loading && <LoadDiv className="mTop10" />}
    </div>
  );
}
