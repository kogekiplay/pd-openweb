import { Component, Fragment } from 'react';
import _ from 'lodash';
import { bool, func, string } from 'prop-types';
import { Icon, ScrollView } from 'ming-ui';
import autoSize from 'ming-ui/components/AutoSize';
import instance from '../../api/instance';
import instanceVersion from '../../api/instanceVersion';
import appManagementApi from 'src/api/appManagement';
import homeAppApi from 'src/api/homeApp';
import worksheetApi from 'src/api/worksheet';
import RecordInfoWrapper from 'src/pages/worksheet/common/recordInfo/RecordInfoWrapper';
import { getTranslateInfo } from 'src/utils/app';
import { addBehaviorLog } from 'src/utils/project';
import { STATUS_ERROR_MESSAGE } from './config';
import Header from './Header';
import StepHeader from './StepHeader';
import Steps from './Steps';
import './index.less';

interface FlowNode {
  id: string;
  name: string;
  type?: number;
}

interface Work {
  type?: number;
  operationTime?: string;
}

interface WorkflowData {
  app: { id: string; name: string };
  flowNode: FlowNode;
  processId: string;
  parentId: string;
  processName: string;
  status: number;
  isApproval: boolean;
  currentWorkIds: string[];
  backFlowNodes: FlowNode[];
  recordTitle?: boolean;
  title?: string;
  operationTypeList?: number[][];
}

interface WorkflowDetails extends WorkflowData {
  currentWork: Work;
  currentWorkItem?: Work;
  works: Array<Work & { flowNode: FlowNode; explain?: string; explainMap?: Record<string, string> }>;
  companyId: string;
}

interface ExecDialogProps {
  id?: string | undefined;
  workId?: string | undefined;
  isLand?: boolean | undefined;
  onRead?: (() => void) | undefined;
  onSave?: (() => void) | undefined;
  onError?: (() => void) | undefined;
  onClose?: ((isError?: boolean) => void) | undefined;
  onLoad?: (() => void) | undefined;
}

interface ExecDialogState {
  data: Partial<WorkflowData>;
  works: Work[];
  currentWork: Work;
  currentWorkItem: Work;
  projectId: string;
  errorMsg: string;
  sheetSwitchPermit: Awaited<ReturnType<typeof worksheetApi.getSwitchPermit>>;
  worksheetId: string;
  rowId: string;
  viewId: string;
  nodeLoading: boolean;
  worksheetLoading: boolean;
}

interface HistoryProps {
  data: Partial<WorkflowData> & Pick<WorkflowData, 'app'>;
  works: Work[];
  currentWork: Work;
  currentWorkItem: Work;
  instanceId: string;
  projectId: string;
  rowId: string;
  worksheetId: string;
  controls?: unknown;
  hideStep?: boolean;
}

interface RecordHeaderProps {
  resultCode?: number;
  isLoading: boolean;
  onRefresh: () => void;
  isRecordLock?: boolean;
}

// Steps infers `never[]` from its untyped default array, but accepts workflow IDs at runtime.
const WorkflowSteps = Steps as (
  props: Omit<Parameters<typeof Steps>[0], 'currents'> & { currents: string[] },
) => ReturnType<typeof Steps>;

const WorkflowHistory = (props: HistoryProps) => {
  return (
    <div className="flexColumn h100">
      <StepHeader
        appId={props.data.app.id}
        processId={props.data.processId}
        instanceId={props.instanceId}
        processName={props.data.processName || ''}
        currentWork={props.currentWork}
        isApproval={props.data.isApproval}
        hideStep={props.hideStep ?? false}
      />
      <ScrollView className="flex">
        <ul className="pAll16 pTop0">
          <WorkflowSteps
            projectId={props.projectId}
            appId={props.data.app.id}
            controls={props.controls}
            currentWork={props.currentWork}
            rowId={props.rowId}
            currentType={props.currentWorkItem.type}
            worksheetId={props.worksheetId}
            works={props.works}
            status={props.data.status}
            currents={props.data.currentWorkIds || []}
          />
        </ul>
      </ScrollView>
    </div>
  );
};

export default class ExecDialog extends Component<ExecDialogProps, ExecDialogState> {
  static override propTypes = {
    id: string,
    isLand: bool,
    workId: string,
    onRead: func,
    onSave: func,
    onError: func,
    onClose: func,
  };

  static defaultProps = {
    id: '',
    workId: '',
    onRead: () => {},
    onSave: () => {},
    onError: () => {},
    onClose: () => {},
  };

  override state: ExecDialogState = {
    data: {},
    works: [],
    currentWork: {},
    currentWorkItem: {},
    projectId: '',
    errorMsg: '',
    sheetSwitchPermit: [],
    worksheetId: '',
    rowId: '',
    viewId: '',
    nodeLoading: true,
    worksheetLoading: true,
  };

  private active = false;
  private detailsGeneration = 0;
  private permitGeneration = 0;
  private identity = '';

  private getIdentity() {
    return JSON.stringify([this.props.id, this.props.workId]);
  }

  override componentDidMount() {
    this.active = true;
    this.identity = this.getIdentity();
    this.getData();
    this.getPermit();
  }

  override componentDidUpdate() {
    const identity = this.getIdentity();
    if (this.identity === identity) return;
    this.identity = identity;
    this.active = true;
    this.setState({
      data: {},
      works: [],
      currentWork: {},
      currentWorkItem: {},
      errorMsg: '',
      projectId: '',
      sheetSwitchPermit: [],
      worksheetId: '',
      rowId: '',
      viewId: '',
      nodeLoading: true,
      worksheetLoading: true,
    });
    this.getData();
    this.getPermit();
  }

  override componentWillUnmount() {
    this.active = false;
    this.detailsGeneration++;
    this.permitGeneration++;
  }

  private close = (...args: [isError?: boolean]) => {
    if (!this.active) return;
    this.active = false;
    this.detailsGeneration++;
    this.permitGeneration++;
    this.props.onClose?.(...args);
  };

  getData = async () => {
    const { id, workId } = this.props;
    const generation = ++this.detailsGeneration;
    const identity = this.getIdentity();
    const isCurrent = () => this.active && identity === this.getIdentity() && generation === this.detailsGeneration;

    try {
      const res: WorkflowDetails = await instanceVersion.get({ id, workId });
      if (!isCurrent()) return;
      const { status, currentWork, currentWorkItem, works, companyId, ...rest } = res;
      const errorMsg = STATUS_ERROR_MESSAGE[status];

      if (errorMsg) {
        this.props.onRead?.();
        if (!isCurrent()) return;
        if (status === 30006) {
          alert(errorMsg, 2);
          this.close(true);
        } else {
          this.setState({ errorMsg, nodeLoading: false });
        }
        return;
      }

      const { app, flowNode } = rest;
      const appId = app.id;
      if (!window[`langData-${appId}`]) {
        const langInfo = await homeAppApi.getAppLangInfo({ appId });
        if (!isCurrent()) return;

        if (langInfo && langInfo.appLangId && langInfo.version !== window[`langVersion-${appId}`]) {
          const lang = await appManagementApi.getAppLangDetail({
            appId,
            appLangId: langInfo.appLangId,
            projectId: langInfo.projectId,
          });
          if (!isCurrent()) return;
          window[`langData-${appId}`] = lang.items;
          window[`langVersion-${appId}`] = langInfo.version;
        }
      }

      const translateNode = (node: FlowNode) => ({
        ...node,
        name: getTranslateInfo(appId, rest.parentId, node.id).nodename || node.name,
      });
      const data = {
        ...rest,
        status,
        app: { ...app, name: getTranslateInfo(appId, null, appId).name || app.name },
        flowNode: translateNode(flowNode),
        processName: getTranslateInfo(appId, null, rest.parentId).name || rest.processName,
        backFlowNodes: rest.backFlowNodes.map(translateNode),
      };
      this.props.onRead?.();
      if (!isCurrent()) return;
      this.setState({
        data,
        currentWork,
        currentWorkItem: currentWorkItem || {},
        works: works.map(({ flowNode, explain, explainMap, ...work }) => ({
          ...work,
          explain: explainMap && explain ? explainMap[md.global.Account.lang] || explain : explain,
          flowNode: translateNode(flowNode),
        })),
        projectId: companyId,
        errorMsg: '',
        nodeLoading: false,
      });
      if (currentWorkItem?.operationTime && isCurrent()) this.props.onSave?.();
    } catch {
      if (!isCurrent()) return;
      this.setState({ nodeLoading: false });
      this.props.onError?.();
    }
  };

  getPermit = async () => {
    const { id, workId } = this.props;
    const generation = ++this.permitGeneration;
    const identity = this.getIdentity();
    const isCurrent = () => this.active && identity === this.getIdentity() && generation === this.permitGeneration;

    try {
      const { worksheetId, viewId, rowId } = await worksheetApi.getWorkItem({ instanceId: id, workId });
      if (!isCurrent()) return;
      if (!worksheetId) {
        this.setState({ worksheetLoading: false });
        this.close(true);
        return;
      }

      const sheetSwitchPermit = await worksheetApi.getSwitchPermit({ worksheetId });
      if (!isCurrent()) return;
      this.setState({ sheetSwitchPermit, viewId, worksheetId, rowId, worksheetLoading: false });
      addBehaviorLog('worksheetRecord', worksheetId, { rowId });
    } catch {
      if (!isCurrent()) return;
      this.setState({ worksheetLoading: false });
      this.props.onError?.();
    }
  };

  onError = async () => {
    const { id, workId } = this.props;
    const generation = this.detailsGeneration;
    const identity = this.getIdentity();
    try {
      await instanceVersion.get({ id, workId });
    } catch {
      // The caller still needs to be notified if the workflow lookup fails.
    } finally {
      if (this.active && identity === this.getIdentity() && generation === this.detailsGeneration)
        this.props.onError?.();
    }
  };

  ownerHandle = async () => {
    const { id, workId } = this.props;
    const { type } = this.state.currentWorkItem;
    const generation = this.detailsGeneration;
    const identity = this.getIdentity();
    try {
      await instance[type === 4 ? 'forward' : 'transfer']({ id, workId, forwardAccountId: 'user-workflow' });
      if (this.active && identity === this.getIdentity() && generation === this.detailsGeneration) this.close();
    } catch {
      // The API reports the failure. Leave the dialog open for another attempt.
    }
  };

  override render() {
    const { id, workId, isLand } = this.props;
    const {
      data,
      works,
      currentWork,
      currentWorkItem,
      projectId,
      errorMsg,
      sheetSwitchPermit = [],
      worksheetId,
      viewId,
      rowId,
      nodeLoading,
      worksheetLoading,
    } = this.state;

    if (!this.active || this.identity !== this.getIdentity() || nodeLoading || worksheetLoading) return null;

    const RecordInfoWrapperComp = isLand ? autoSize(RecordInfoWrapper) : RecordInfoWrapper;

    return (
      <RecordInfoWrapperComp
        key={this.identity}
        notDialog={isLand}
        from={_.get(data, 'flowNode.type') === 5 ? 3 : 4}
        sheetSwitchPermit={sheetSwitchPermit}
        viewId={viewId}
        recordId={rowId}
        worksheetId={worksheetId}
        recordTitle={data.recordTitle && data.title ? data.title.replace(/(<([^>]+)>)/gi, '') : ''}
        renderHeader={({ resultCode, isLoading, onRefresh, isRecordLock }: RecordHeaderProps) => {
          return (
            <Header
              projectId={projectId}
              data={data}
              works={works}
              currentWorkItem={currentWorkItem}
              errorMsg={errorMsg}
              sheetSwitchPermit={sheetSwitchPermit}
              viewId={viewId}
              rowId={rowId}
              worksheetId={worksheetId}
              noAuth={resultCode === 7 || isRecordLock}
              instanceId={id}
              isLoading={isLoading}
              onRefresh={() => {
                this.getData();
                this.getPermit();
                onRefresh();
              }}
              {...this.props}
              onClose={this.close}
            />
          );
        }}
        renderAbnormal={() => {
          return (
            <Fragment>
              <Icon type="info" style={{ color: 'var(--color-warning)' }} className="Font48" />
              <div className="Font17 Bold mTop15 textPrimary">{_l('当前记录无权限，无法查看')}</div>
              {!!data.operationTypeList?.[0]?.length && (
                <div className="mTop15 colorPrimary hoverColorPrimaryDark pointer Font14" onClick={this.ownerHandle}>
                  {_l('转交给流程拥有者处理')}
                </div>
              )}
            </Fragment>
          );
        }}
        workflow={
          data.app && (
            <WorkflowHistory
              projectId={projectId}
              data={{ ...data, app: data.app }}
              works={works}
              currentWorkItem={currentWorkItem || {}}
              currentWork={currentWork}
              rowId={rowId}
              instanceId={id || ''}
              worksheetId={worksheetId}
            />
          )
        }
        instanceId={id}
        workId={workId}
        hideRecordInfo={this.close}
        visible
        onError={this.onError}
      />
    );
  }
}
