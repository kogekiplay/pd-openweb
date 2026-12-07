import { Component } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { LoadDiv } from 'ming-ui';
import appManagementApi from 'src/api/appManagement';
import homeAppApi from 'src/api/homeApp';
import preall from 'src/common/preall';
import { applyAppTheme } from 'src/common/theme';
import UnusualContent from 'src/components/UnusualContent';
import CustomPageContent from 'src/pages/customPage/pageContent';
import MobileCustomPage from 'src/pages/Mobile/CustomPage';
import { changeAppColor } from 'src/pages/PageHeader/redux/action';
import store from 'src/redux/configureStore';
import socketInit from 'src/socket';
import { browserIsMobile, pathCompletion } from 'src/utils/common';
import './index.less';

const isMobile = browserIsMobile();

interface EmbedPageState {
  loading: boolean;
  data: null;
  status?: number | undefined;
}

export default class EmbedPage extends Component<any, EmbedPageState> {
  declare appId: string;
  declare pageId: string;

  constructor(props: EmbedPage['props']) {
    super(props);
    const pathname = location.pathname.split(/.*\/embed\/page\/(.*?)\//).filter(o => o);
    const [appId, pageId] = pathname;
    this.state = {
      loading: true,
      data: null,
    };
    this.appId = appId!;
    this.pageId = pageId!;
  }
  override componentDidMount() {
    const { appId } = this;
    homeAppApi
      .checkApp({ appId })
      .then(status => {
        homeAppApi.getApp({ appId, getLang: true }).then(async data => {
          const { langInfo } = data;
          (window as unknown as { appInfo: typeof data }).appInfo = data;
          if (langInfo && langInfo.appLangId && langInfo.version !== window[`langVersion-${appId}`]) {
            const lang = await appManagementApi.getAppLangDetail({
              projectId: data.projectId,
              appId,
              appLangId: langInfo.appLangId,
            });
            window[`langData-${appId}`] = lang.items;
            window[`langVersion-${appId}`] = langInfo.version;
          }

          this.setState({ loading: false, status });
          window[`timeZone_${this.appId}`] = data.timeZone;
          if (data.iconColor) {
            applyAppTheme(data.iconColor);
          }
          store.dispatch(changeAppColor(''));
        });
      })
      .catch(() => {
        location.href = pathCompletion('/login');
      });
    socketInit();
  }
  renderPage() {
    const { status } = this.state;

    if (status !== 1) {
      return <UnusualContent status={status} appId={this.appId} />;
    }

    if (isMobile) {
      const params = {
        appId: this.appId,
        worksheetId: this.pageId,
      };
      return <MobileCustomPage match={{ params, path: location.pathname }} />;
    } else {
      return <CustomPageContent ids={{ appId: this.appId, worksheetId: this.pageId }} id={this.pageId} />;
    }
  }
  override render() {
    const { loading } = this.state;
    return <Provider store={store}>{loading ? <LoadDiv /> : this.renderPage()}</Provider>;
  }
}

const Comp = preall(EmbedPage);
const root = createRoot(document.getElementById('app')!);

root.render(<Comp />);
