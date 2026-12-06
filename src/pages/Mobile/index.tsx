import React from 'react';
import { createRoot } from 'react-dom/client';
import { useLocation } from 'react-router';
import preall from 'src/common/preall';
import { navigateTo } from 'src/router/navigateTo';
import { getPathWithoutSubPath } from 'src/utils/common';
import retryableComponent from 'src/utils/retryableComponent';
import type { MobileRuntimeProps } from './routeRuntime';
import './index.less';

export interface MobileFallbackProps {
  isPortal: boolean;
}

function MobileFallback({ isPortal }: MobileFallbackProps) {
  const location = useLocation();

  // 原来这段是写在 <Route render={...}> 里的，也就是【渲染期间】直接调 navigateTo。
  // v4 能这么用，但在 React 18/19 的并发渲染下，渲染期做导航这类副作用是不安全的
  //（可能被丢弃或重复执行）。搬进 useEffect，语义是「挂载后按当前路径纠正一次」。
  React.useEffect(() => {
    const home = '/mobile/dashboard';
    const page = '/mobile/recordList/';
    const record = '/mobile/record/';
    const pathname = getPathWithoutSubPath(location.pathname);
    const setHash = (url: string) => navigateTo(url + decodeURIComponent(location.hash), true);

    if (pathname.includes(record)) {
      const param = pathname.replace(record, '').split('/');
      const [appId, worksheetId, viewId, rowId] = param;

      setHash(viewId ? home : `${record}${appId}/${worksheetId}/null/${rowId}`);
    } else if (pathname.includes(page)) {
      const param = pathname.replace(page, '').split('/');
      setHash(param.length === 1 ? `/mobile/app/${param[0]}` : home);
    } else if (!isPortal) {
      setHash(home);
    }
  }, [location.pathname, location.hash, isPortal]);

  return null;
}

const Runtime = retryableComponent<MobileRuntimeProps>(async () => {
  const { default: load } = await import(/* webpackChunkName: 'mobile-runtime' */ './routeRuntime');
  return load();
});
const App = preall(() => <Runtime Fallback={MobileFallback} />);

createRoot(document.getElementById('app')!).render(<App />);
