import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import _ from 'lodash';
import { LoadDiv } from 'ming-ui';
import sheetApi from 'src/api/worksheet';
import { SHARE_STATE, ShareState, VerificationPass } from 'worksheet/components/ShareState';
import preall from 'src/common/preall';
import AntdThemeProvider from 'src/common/providers/theme/AntdThemeProvider';
import RestrictAccessStatus from 'src/components/restrictAccessStatus';
import globalEvents from 'src/router/globalEvents';
import { shareGetAppLangDetail } from 'src/utils/app';
import { pathCompletion } from 'src/utils/common';
import RecordShare from './RecordShare';

const Entry = () => {
  const [loading, setLoading] = useState(true);
  const [share, setShare] = useState<{ resultCode?: number; data?: React.ComponentProps<typeof RecordShare>["data"]; errorMessage?: string }>({});
  let shareId;
  let printId: string | undefined;

  if (location.pathname.indexOf('public/print') >= 0) {
    const ids = location.pathname.match(/.*\/public\/print\/(.*)/)![1]!.split('&&');
    shareId = ids[0];
    printId = ids[1];
  } else {
    shareId = location.pathname.match(/.*\/public\/record\/(.*)/)![1];
  }

  const activeSession = useRef<object | null>(null);

  useEffect(() => {
    const session = {};
    activeSession.current = session;
    const clientId = sessionStorage.getItem(shareId!);
    window.clientId = clientId!;
    getShareInfoByShareId({ clientId, printId }, session)
      .then(result => {
        if (activeSession.current !== session) return;
        const data = result?.data || {};
        if (!data.rowId && ![14, 18, 19, 300016].includes(result?.resultCode)) {
          location.href = pathCompletion(`/public/view/${shareId}`);
          return;
        }
        if (data.rowId) initializeShare(data);
        setShare(result);
        setLoading(false);
      })
      .catch(error => {
        if (activeSession.current !== session) return;
        setLoading(false);
        setShare({
          resultCode: error?.errorCode || -1,
          errorMessage: error?.errorMessage || _l('网络错误，请稍后重试'),
        });
      });
    return () => {
      activeSession.current = null;
    };
  }, [shareId, printId]);

  const initializeShare = ({ appId, projectId }: { appId: string; projectId: string }) => {
    localStorage.setItem('currentProjectId', projectId);
    preall({ type: 'function' }, { allowNotLogin: true, requestParams: { projectId } });
    (window as typeof window & { appInfo: { id: string; [key: string]: unknown } }).appInfo = { id: appId };
    globalEvents();
  };

  const getShareInfoByShareId = async (data: ApiArgs, session: object) => {
    const result = await sheetApi.getShareInfoByShareId({ shareId, ...data });
    if (activeSession.current !== session) return result;
    const clientId = _.get(result, 'data.identity');
    const printClientId = _.get(result, 'data.clientId');
    const { appId, projectId } = result.data || {};
    window.clientId = printClientId;
    if (clientId) sessionStorage.setItem(shareId!, clientId);
    if (printClientId && !sessionStorage.getItem('clientId')) sessionStorage.setItem('clientId', printClientId);
    if (result.resultCode === 1 && projectId && appId) await shareGetAppLangDetail({ projectId, appId });
    return result;
  };

  const validatePassword = async (value: string, captchaResult: ApiArgs) => {
    const session = activeSession.current;
    if (!value || !session) throw _l('请输入密码访问');
    const result = await getShareInfoByShareId({ ...captchaResult, password: value, printId }, session).catch(error => {
      if (activeSession.current === session && error?.errorCode === 300016) setShare({ resultCode: 300016 });
      throw error?.errorMessage || _l('网络错误，请稍后重试');
    });
    if (activeSession.current === session) {
      if (result.resultCode === 1) {
        if (!share.data?.rowId) initializeShare(result.data);
        setShare(result);
      }
      if (result.resultCode === 300016) setShare({ resultCode: 300016 });
    }
    if (result.resultCode !== 1) throw SHARE_STATE[result.resultCode] || _l('无法访问，请稍后重试');
    return result;
  };

  if (loading) {
    return (
      <div className="w100 h100 flexColumn alignItemsCenter justifyContentCenter">
        <LoadDiv />
      </div>
    );
  }

  if (share.resultCode === 300016) {
    return <RestrictAccessStatus />;
  }

  if ([14, 18, 19].includes(share.resultCode!)) {
    return <VerificationPass validatorPassPromise={validatePassword} />;
  }

  return share.resultCode === 1 ? <RecordShare data={share.data!} /> : <ShareState code={share.resultCode!} />;
};

const root = createRoot(document.getElementById('app')!);

root.render(
  <AntdThemeProvider>
    <Entry />
  </AntdThemeProvider>,
);
