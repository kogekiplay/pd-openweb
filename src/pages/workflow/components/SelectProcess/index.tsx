import { Component, Fragment } from 'react';
import _ from 'lodash';
import PropTypes from 'prop-types';
import { Button, Dialog, Dropdown, LoadDiv } from 'ming-ui';
import processVersion from '../../api/processVersion';
import ajaxRequest from 'src/api/appManagement';
import '../SelectUsersFromApp/index.less';

interface ProcessListItem {
  id?: string | undefined;
  name?: string | undefined;
  triggerId?: string | undefined;
}
interface SelectProcessProps {
  appId?: string | undefined;
  companyId: string;
  processListType: number | string;
  filterProcessId?: string | undefined;
  onOk?: ((...args: any[]) => void) | undefined;
  onCancel?: (() => void) | undefined;
}

export default class SelectProcess extends Component<SelectProcessProps, any> {
  private appRequestId = 0;
  private processRequestId = 0;

  static override propTypes = {
    appId: PropTypes.string,
    companyId: PropTypes.string.isRequired,
    processListType: PropTypes.string.isRequired,
    filterProcessId: PropTypes.string,
    onOk: PropTypes.func,
    onCancel: PropTypes.func,
  };

  static defaultProps = {
    appId: '',
    onOk: () => {},
    onCancel: () => {},
  };

  constructor(props: SelectProcessProps) {
    super(props);

    this.state = {
      selectAppId: props.appId,
      selectProcessId: '',
      appList: null,
      processList: [],
    };
  }

  override componentDidMount() {
    const { selectAppId } = this.state;

    this.getAppList();

    if (selectAppId) {
      this.getProcessByApp(selectAppId);
    }
  }

  override componentWillUnmount() {
    ++this.appRequestId;
    ++this.processRequestId;
  }

  /**
   * 获取所有的应用
   */
  getAppList() {
    const requestId = ++this.appRequestId;
    const { selectAppId } = this.state;

    ajaxRequest.getManagerApps({ projectId: this.props.companyId }).then(result => {
      if (requestId !== this.appRequestId) return;
      // 接口给的是应用列表，这里转成下拉选项；另起一个变量，不复用 result（两者形状不同）
      const appList = result.map(({ appId, appName }) => {
        if (selectAppId === appId) {
          appName += _l('（本应用）');
        }

        return {
          value: appId,
          text: appName,
        };
      });

      this.setState({ appList });

      const { selectAppId: currentAppId } = this.state;
      if (!currentAppId && appList.length) {
        this.setState({ selectAppId: appList[0]!.value! });
        this.getProcessByApp(appList[0]!.value!);
      }
    });
  }

  /**
   * 根据应用获取流程
   */
  getProcessByApp(appId: string) {
    const requestId = ++this.processRequestId;
    const { processListType, filterProcessId } = this.props;

    processVersion.list({ relationId: appId, processListType }).then(data => {
      if (requestId !== this.processRequestId) return;
      const processList: { value?: string | undefined; text?: string | undefined; triggerId?: string | undefined }[] =
        [];

      data.forEach((item: { processList: ProcessListItem[] }) => {
        item.processList
          .filter(
            item =>
              (processListType !== 13 || (processListType === 13 && item.triggerId)) && item.id !== filterProcessId,
          )
          .forEach(({ id, name, triggerId }: ProcessListItem) => {
            processList.push({
              value: id,
              text: name,
              triggerId,
            });
          });
      });

      this.setState({ processList });
    });
  }

  /**
   * 渲染内容
   */
  renderContent() {
    const { onOk, onCancel, processListType } = this.props;
    const { selectAppId, selectProcessId, appList, processList } = this.state;

    return (
      <Fragment>
        <div className="formItem flexRow mTop10">
          <div className="label">{_l('应用')}</div>
          <div className="content">
            <Dropdown
              border
              className="w100"
              placeholder={_l('请选择')}
              noData={_l('没有可选的应用')}
              openSearch
              value={selectAppId}
              data={appList}
              onChange={id => {
                this.setState({ selectAppId: id, selectProcessId: '', processList: [] });
                this.getProcessByApp(id);
              }}
            />
          </div>
        </div>
        <div className="formItem flexRow mTop15">
          <div className="label">{processListType === 11 ? _l('审批流程') : _l('循环流程')}</div>
          <div className="content">
            <Dropdown
              border
              className="w100"
              placeholder={_l('请选择')}
              noData={processListType === 11 ? _l('没有可选的审批流程') : _l('没有可选的循环流程')}
              openSearch
              value={selectProcessId}
              data={processList}
              onChange={id => this.setState({ selectProcessId: id })}
            />
          </div>
        </div>
        <div className="btns TxtRight mTop20">
          <Button type="link" onClick={onCancel}>
            {_l('取消')}
          </Button>
          <Button
            disabled={!selectAppId || !selectProcessId}
            onClick={() => {
              onOk!({
                appId: selectAppId,
                processId: selectProcessId,
                triggerId: _.find(processList, o => o.value === selectProcessId).triggerId,
              });
              onCancel!();
            }}
          >
            {_l('确定')}
          </Button>
        </div>
      </Fragment>
    );
  }

  override render() {
    const { onCancel, processListType } = this.props;
    const { appList } = this.state;

    return (
      <Dialog
        className="selectUserFromAppDialog"
        visible
        title={processListType === 11 ? _l('从已有审批流程复制') : _l('选择循环流程')}
        overlayClosable={false}
        footer={null}
        onCancel={onCancel}
      >
        {appList === null ? <LoadDiv /> : this.renderContent()}
      </Dialog>
    );
  }
}
