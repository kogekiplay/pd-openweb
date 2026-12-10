import { Component, lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import cx from 'classnames';
import _ from 'lodash';
import { LoadDiv } from 'ming-ui';
import appManagementApi from 'src/api/appManagement';
import 'worksheet/common/WorkSheetFilter/WorkSheetFilter.less';
import preall from 'src/common/preall';
import AntdThemeProvider from 'src/common/providers/theme/AntdThemeProvider';
import RestrictAccessStatus from 'src/components/restrictAccessStatus';
import abnormal from 'src/pages/worksheet/assets/abnormal.png';
import store from 'src/redux/configureStore';
import { shareGetAppLangDetail } from 'src/utils/app';
import { getRequest } from 'src/utils/common';
import './index.less';

interface PublicShareChartState {
  data: ApiPayload | null;
  loading: boolean;
  errorCode?: number | null;
}

const { hideHeader } = getRequest();
const LoadableChartDialog = lazy(() => import('../ChartDialog'));
const SHARE_REFRESH_INTERVAL = 58 * 60 * 1000;

if (hideHeader === 'true') {
  // 嵌入页的默认语言只写缓存，避免覆盖宿主的语言 Cookie。
  if (window.top !== window.self) {
    safeLocalStorageSetItem('i18n_langtag', 'zh-Hans');
  } else {
    setCookie('i18n_langtag', 'zh-Hans');
  }
}

export default class PublicShareChart extends Component<any, any> {
  declare state: Readonly<PublicShareChartState>;
  declare isUnmounted: boolean;
  declare refreshTimer: NodeJS.Timeout | undefined;
  private refreshVersion = 0;

  constructor(props: ApiPayload) {
    super(props);
    this.state = {
      loading: true,
      data: null,
    };
    this.isUnmounted = false;
  }

  override componentDidMount() {
    this.isUnmounted = false;
    this.refreshShareInfo();
    this.refreshTimer = setInterval(() => {
      this.refreshShareInfo({ showLoading: true });
    }, SHARE_REFRESH_INTERVAL);
  }

  override componentWillUnmount() {
    this.isUnmounted = true;
    this.refreshVersion += 1;
    clearInterval(this.refreshTimer);
  }

  refreshShareInfo({ showLoading = false } = {}) {
    if (this.isUnmounted) return undefined;
    const version = ++this.refreshVersion;
    const isCurrent = () => !this.isUnmounted && version === this.refreshVersion;
    const pathname = location.pathname.split('/');
    const id = pathname[pathname.length - 1];
    const clientId = sessionStorage.getItem(id!);
    window.clientId = clientId!;

    if (showLoading) {
      this.setState({
        loading: true,
        errorCode: null,
      });
    }

    return appManagementApi
      .getEntityShareById({
        id,
        sourceType: 31,
        clientId,
      })
      .then(async data => {
        if (!isCurrent()) return;
        const shareData = data.data || {};
        const { appId, projectId } = shareData;
        safeLocalStorageSetItem('currentProjectId', projectId);
        preall(
          {
            type: 'function',
          },
          {
            allowNotLogin: true,
            requestParams: {
              projectId,
            },
          },
        );
        const resultClientId = _.get(data, 'data.clientId');
        window.clientId = resultClientId;
        resultClientId && sessionStorage.setItem(id!, resultClientId);

        if (data.resultCode === 1 && appId && projectId) {
          (window as typeof window & { appInfo: { id: string; [key: string]: unknown } }).appInfo = {
            id: appId,
          };
          await shareGetAppLangDetail({
            appId,
            projectId,
          });
        }

        if (!isCurrent()) {
          return;
        }

        this.setState({
          data,
          loading: false,
          errorCode: null,
        });
      })
      .catch(err => {
        if (!isCurrent()) {
          return;
        }

        this.setState({
          loading: false,
          errorCode: err.errorCode,
        });
      });
  }

  renderChart() {
    const { resultCode, data } = this.state.data;
    return resultCode === 1 ? (
      <Suspense fallback={<LoadDiv className="mTop10" />}>
        <LoadableChartDialog
          className={cx({
            hideHeader: hideHeader === 'true',
          })}
          permissions={false}
          sourceType={1}
          nodialog={true}
          settingVisible={false}
          report={{
            id: data.sourceId,
          }}
          appId={data.appId}
          projectId={data.projectId}
          themeColor={data.appIconColor}
        />
      </Suspense>
    ) : (
      <div
        className="h100 w100 flexColumn valignWrapper bgPrimary"
        style={{
          justifyContent: 'center',
        }}
      >
        <img
          style={{
            width: 230,
          }}
          src={abnormal}
        />
        <div className="Font17 mTop20">{_l('分享已经关闭')}</div>
      </div>
    );
  }

  override render() {
    const { loading, errorCode } = this.state;

    if (errorCode === 300016) {
      return <RestrictAccessStatus />;
    }

    return (
      <Provider store={store}>
        {loading ? (
          <div className="h100 flexRow flexCenter">
            <LoadDiv />
          </div>
        ) : (
          this.renderChart()
        )}
      </Provider>
    );
  }
}
const root = createRoot(document.getElementById('app')!);
root.render(
  <AntdThemeProvider>
    <PublicShareChart />
  </AntdThemeProvider>,
);
