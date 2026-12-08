import { Component } from 'react';
import { connect } from 'react-redux';
import _ from 'lodash';
import { LoadDiv } from 'ming-ui';
import { upgradeVersionDialog } from 'src/components/upgradeVersion';
import * as actions from 'src/pages/chat/redux/actions';
import { emitter, pathCompletion } from 'src/utils/common';

class AppLib extends Component<any, { projectId: string | null; libraryLoadFailed: boolean; str?: string }> {
  private libraryRequest: object | undefined;
  private libraryInitialized = false;

  constructor(props: AppLib['props']) {
    super(props);
    this.state = {
      projectId: localStorage.getItem('currentProjectId'),
      libraryLoadFailed: false,
    };
  }

  override componentDidMount() {
    $('.loadBoxForWarehouse').hide();
    emitter.addListener('CHANGE_CURRENT_PROJECT', this.reload);
    void this.loadLibrary();
  }

  loadLibrary = async () => {
    if (this.libraryRequest || this.libraryInitialized) return;
    const request = {};
    this.libraryRequest = request;
    if (this.state.libraryLoadFailed) this.setState({ libraryLoadFailed: false });

    try {
      const { md = {} } = window;
      const { global = {} } = md;
      const { Config = {}, Account = {} } = global;
      const { AppFileServer = '' } = Config;
      const { accountId = '', projects = [], avatar } = Account;
      const param = {
        upgradeVersionDialog: (data: Parameters<typeof upgradeVersionDialog>[0]) => {
          if (data.projectId === 'external') {
            alert(_l('安装失败'), 3);
          }

          const licenseType = _.get(_.find(projects, item => item.projectId === data.projectId) || {}, 'licenseType');

          return upgradeVersionDialog({ ...data, isFree: licenseType === 0 });
        },
        MDAppLibraryId: 'containerAppLib',
        getUrl:
          (!window.platformENV.isLocal && !window.platformENV.isOverseas) ||
          md?.global?.SysSettings?.templateLibraryTypes === '2'
            ? __api_server__.main
            : window.platformENV.isOverseas
              ? 'https://pd.nocoly.com/wwwapi/'
              : 'https://pd.mingdao.com/api/',
        previewWebUrl: window.platformENV.isOverseas ? 'https://pd.nocoly.com/' : undefined,
        installUrl: AppFileServer,
        accountId,
        projects,
        // getUrl: 'http://wwwapi-next.dev.mingdao.net/', //"http://wwwapi.dev.mingdao.net/",
        // installUrl: 'http://118.24.27.163:29288/',
        isPrivate: window.platformENV.isOverseas || window.platformENV.isLocal,
        avatar: avatar,
        contactUser: (accountId: string) => {
          this.props['dispatch'](actions.addUserSession(accountId));
        },
      }; //调整成用本地文件

      await import('src/library/applibrary_v2');
      if (this.libraryRequest !== request) return;
      if (!window['MDLibrary']) {
        this.setState({ libraryLoadFailed: true });
        return;
      }
      await window['MDLibrary'](param);
      if (this.libraryRequest !== request) return;
      this.libraryInitialized = true;
    } catch {
      if (this.libraryRequest === request) this.setState({ libraryLoadFailed: true });
    } finally {
      if (this.libraryRequest === request) this.libraryRequest = undefined;
    }
  };

  override componentWillUnmount() {
    this.libraryRequest = undefined;
    let divStr = $(`script[src="${this.state.str}"]`);
    divStr.length > 0 && divStr.remove();
    $('html').removeClass('appListPage');
    emitter.removeListener('CHANGE_CURRENT_PROJECT', this.reload);
  }

  reload = () => {
    const projectId = localStorage.getItem('currentProjectId');

    if (projectId !== this.state.projectId) {
      location.href = pathCompletion(`/app/lib?projectId=${projectId}`);
    }
  };

  override render() {
    return (
      <div id="containerAppLib">
        {this.state.libraryLoadFailed ? (
          <button type="button" className="Hand" onClick={this.loadLibrary}>
            {_l('应用库加载失败，点击重试')}
          </button>
        ) : (
          <LoadDiv
            style={{
              paddingTop: document.documentElement.clientHeight / 2,
              paddingBottom: document.documentElement.clientHeight / 2,
            }}
          />
        )}
      </div>
    );
  }
}
export default connect()(AppLib);
