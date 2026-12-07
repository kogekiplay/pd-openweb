import { Fragment, useCallback, useMemo, useRef } from 'react';
import { useSetState } from 'react-use';
import { Select } from 'antd';
import _ from 'lodash';
import appManagementAjax from 'src/api/appManagement';

const PAGE_SIZE = 50;

export default function SearchApp({ projectId, className, mode, onChange = () => {} }: { projectId?: string | undefined; className?: string; [key: string]: any }) {
  const [state, setState] = useSetState<{
    appList: { label: string | undefined; value: string | undefined }[];
    pageIndex: number;
    keyword: string;
    isMoreApp: boolean;
    loadingApp: boolean;
    appId: string | string[] | undefined;
  }>({
    appList: [],
    pageIndex: 1,
    keyword: '',
    isMoreApp: true,
    loadingApp: false,
    appId: undefined,
  });
  const { appList, pageIndex, keyword, isMoreApp, loadingApp, appId } = state;
  const appPromiseRef = useRef<ReturnType<typeof appManagementAjax.getAppsByProject> | null>(null);
  let extra = {};

  const getAppList = useCallback(
    (params: { pageIndex?: number | undefined; keyword?: string | undefined } = {}) => {
      if (appPromiseRef.current && appPromiseRef.current.abort) {
        appPromiseRef.current.abort();
      }

      const nextPage = params.pageIndex || pageIndex;

      nextPage === 1 && setState({ loadingApp: true });

      appPromiseRef.current = appManagementAjax.getAppsByProject({
        projectId,
        status: '',
        order: 3,
        pageIndex: nextPage,
        pageSize: PAGE_SIZE,
        keyword: params.keyword || keyword,
      });

      appPromiseRef.current
        .then(({ apps = [] }) => {
          const newList = (apps || []).map(item => ({ label: item.appName, value: item.appId }));

          setState({
            loadingApp: false,
            appList: nextPage === 1 ? newList : [...appList, ...newList],
            pageIndex: nextPage + 1,
            isMoreApp: newList.length >= PAGE_SIZE,
          });
        })
        .catch(() => {
          setState({ loadingApp: false });
        });
    },
    [projectId],
  );

  const debouncedSearch = useMemo(
    () =>
      _.debounce(value => {
        setState({ keyword: value });
        getAppList({ pageIndex: 1, keyword: value });
      }, 500),
    [],
  );

  const handleScroll = useCallback(
    (e: import('react').UIEvent<HTMLElement>) => {
      const { scrollTop, scrollHeight, offsetHeight } = e.target as HTMLElement;

      if (scrollTop + offsetHeight >= scrollHeight - 5 && isMoreApp && !loadingApp) {
        getAppList();
      }
    },
    [getAppList],
  );

  if (mode === 'multiple') {
    extra = {
      mode: 'multiple',
      maxTagCount: 'responsive',
    };
  }

  return (
    <Fragment>
      <Select
        className={`mdAntSelect ${className}`}
        placeholder={_l('全部应用')}
        showSearch={{ filterOption: (input, option) => option!.label!.toLowerCase().includes(input.toLowerCase()), onSearch: debouncedSearch }}
        allowClear
        suffixIcon={null}
        value={appId}
        options={appList}
        {...extra}
        notFoundContent={<span className="textSecondary">{_l('无搜索结果')}</span>}
        onFocus={() => !appList.length && getAppList()}
        onChange={value => {
          setState({ appId: value });
          onChange(value);
        }}
        onPopupScroll={handleScroll}
        onClear={() => {
          setState({ keyword: '', pageIndex: 1 });
          getAppList({ keyword: '', pageIndex: 1 });
        }}
      />
    </Fragment>
  );
}
