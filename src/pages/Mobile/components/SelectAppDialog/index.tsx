import { Fragment, useEffect, useMemo } from 'react';
import { useSetState } from 'react-use';
import { Button, Popup } from 'antd-mobile';
import _ from 'lodash';
import { Icon, Input, LoadDiv, ScrollView, SvgIcon } from 'ming-ui';
import appManagementApi from 'src/api/appManagement';
import './index.less';

const RESULT_IS_DATA = ['getManagerApps', 'getUserApp', 'getMyApp'];
const NO_PAGE = ['getManagerApps', 'getUserApp', 'getMyApp'];

export default function SelectAppDialog(props: any) {
  const { visible, projectId, ajaxFun = 'getAppsForProject', onClose, onOk, filterFun = () => {} } = props;

  const [stateData, setStateData] = useSetState({
    pageIndex: 1,
    loading: true,
    noMore: false,
    keyWords: '',
    appList: [] as { appId: string; appName: string; iconColor: string; iconUrl: string }[],
    selectedApps: props.selectedApps,
  });
  const { pageIndex, loading, noMore, keyWords, appList, selectedApps } = stateData;
  const selectedAppIds = selectedApps.map((item: any) => item.appId);

  const onSort = (data: any) => data.sort((a: any, b: any) => (new Date(b.createTime) as unknown as number) - (new Date(a.createTime) as unknown as number));

  const getProjectAppList = () => {
    if (!loading) return;
    (appManagementApi[ajaxFun as keyof typeof appManagementApi] as (args: ApiArgs) => ApiResult)({
      projectId,
      status: '',
      order: 3,
      pageSize: 50,
      pageIndex,
      keyword: _.trim(keyWords),
    }).then((res: any) => {
      let apps = RESULT_IS_DATA.includes(ajaxFun) ? res : res.apps;
      apps = apps.filter(filterFun);
      const list = NO_PAGE.includes(ajaxFun) ? onSort(apps) : apps;
      setStateData({
        loading: false,
        noMore: apps.length < 50 || NO_PAGE.includes(ajaxFun),
        appList: pageIndex > 1 ? appList.concat(list) : list,
        keyWords,
      });
    });
  };

  // 原来是 useCallback(_.debounce(…)) 且没给依赖数组：每次渲染都新建一个防抖函数，
  // 只是因为搜索框不受控、打字不触发重渲染才碰巧有效。改成按 ajaxFun 缓存同一个（setStateData 本身是稳定的）
  const onSearch = useMemo(
    () =>
      _.debounce((value: string) => {
        setStateData(NO_PAGE.includes(ajaxFun) ? { keyWords: value } : { loading: true, pageIndex: 1, keyWords: value });
      }, 500),
    [ajaxFun],
  );

  const onScrollEnd = () => {
    if (!noMore && !loading) {
      setStateData({ loading: true, pageIndex: pageIndex + 1 });
    }
  };

  useEffect(() => {
    if (NO_PAGE.includes(ajaxFun) && !!appList.length) return;

    getProjectAppList();
  }, [loading, pageIndex, keyWords]);

  return (
    <Popup className="mobileModal selectAppDialog" position="bottom" visible={visible} onClose={onClose}>
      {loading && pageIndex === 1 && !_.trim(keyWords) ? (
        <LoadDiv className="mTop50" />
      ) : (
        <Fragment>
          <div className="searchWrap flexRow">
            <Icon icon="search" className="textTertiary" />
            <Input className="flex" placeholder={_l('搜索')} onChange={onSearch} />
          </div>
          <ScrollView className="appListWrap flex overflowHidden" onScrollEnd={onScrollEnd}>
            {appList
              .filter(item => !NO_PAGE.includes(ajaxFun) || item.appName.toLowerCase().includes(keyWords.toLowerCase()))
              .map(item => {
                return (
                  <div
                    key={item.appId}
                    className="flexRow alignItemsCenter appItem"
                    onClick={() => {
                      const apps = _.includes(selectedAppIds, item.appId)
                        ? selectedApps.filter((v: any) => v.appId !== item.appId)
                        : selectedApps.concat(item);
                      setStateData({
                        selectedApps: apps,
                      });
                    }}
                  >
                    <div className="appIcon" style={{ background: item.iconColor }}>
                      <SvgIcon url={item.iconUrl} fill="var(--color-white)" size={20} />
                    </div>
                    <div className="mLeft15 flexRow flex appName h100 alignItemsCenter">
                      <div className="flex overflow_ellipsis">{item.appName}</div>
                      {_.includes(selectedAppIds, item.appId) && (
                        <Icon icon="done" className="colorPrimary Font18 mLeft10" />
                      )}
                    </div>
                  </div>
                );
              })}
            {loading && pageIndex > 1 && <LoadDiv />}
          </ScrollView>
          <div className="footer flexRow">
            <Button className="flex mLeft6 mRight6 Font13 bold textSecondary" onClick={onClose}>
              {_l('取消')}
            </Button>
            <Button
              className="flex mLeft6 mRight6 Font13 bold"
              color="primary"
              onClick={() => {
                onOk(selectedApps);
                onClose();
              }}
            >
              {_l('确认')}
            </Button>
          </div>
        </Fragment>
      )}
    </Popup>
  );
}
