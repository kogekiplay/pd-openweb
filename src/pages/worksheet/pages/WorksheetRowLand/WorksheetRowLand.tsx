import { Component, type ReactNode } from 'react';
import { shallowEqual } from 'react-redux';
import { connect } from 'react-redux';
import cx from 'classnames';
import _ from 'lodash';
import LoadDiv from 'ming-ui/components/LoadDiv';
import homeAppAjax from 'src/api/homeApp';
import worksheetAjax from 'src/api/worksheet';
import FixedContent from 'src/components/FixedContent';
import { canEditApp } from 'src/pages/worksheet/redux/actions/util';
import type { RootState } from 'src/redux/types';
import { navigateTo } from 'src/router/navigateTo';
import withRouter from '../../../../router/withRouter';
import RecordInfoWrapper from '../../common/recordInfo/RecordInfoWrapper';
import './WorksheetRowLand.less';

interface WorksheetRowParams {
  appId?: string | undefined;
  worksheetId: string;
  rowId: string;
  viewId?: string | undefined;
}
interface WorksheetRowLandProps {
  match: { params: WorksheetRowParams };
  appPkg: RootState['appPkg'];
}
interface WorksheetRowLandState extends WorksheetRowParams {
  loading: boolean;
  loadingSwitchPermit: boolean;
  switchPermitFailed: boolean;
  sheetSwitchPermit: HapApi.MD.Entity.Worksheet.SwitchPermitModel[];
  landRightComp?: ReactNode;
}

class WorksheetRowLand extends Component<WorksheetRowLandProps, WorksheetRowLandState> {
  private navigationId = 0;
  private permitRequestId = 0;
  private unmounted = false;

  constructor(props: WorksheetRowLandProps) {
    super(props);
    const { match } = this.props;
    const appId = md.global.Account.isPortal ? md.global.Account.appId : match.params.appId;
    this.state = {
      loading: !appId,
      worksheetId: match.params.worksheetId,
      rowId: match.params.rowId,
      appId,
      viewId: match.params.viewId,
      sheetSwitchPermit: [],
      loadingSwitchPermit: true,
      switchPermitFailed: false,
    };
  }
  override componentDidMount() {
    this.unmounted = false;
    this.loadSwitchPermit(true);
  }

  private loadSwitchPermit = (resolveApp = false) => {
    const { loading, appId, worksheetId, rowId } = this.state;
    const navigationId = this.navigationId;
    const requestId = ++this.permitRequestId;
    this.setState({ loadingSwitchPermit: true, switchPermitFailed: false, sheetSwitchPermit: [] });
    worksheetAjax
      .getSwitchPermit({ appId, worksheetId })
      .then(res => {
        if (requestId !== this.permitRequestId) return;
        this.setState({ loadingSwitchPermit: false, sheetSwitchPermit: res }, () => {
          if (
            resolveApp &&
            requestId === this.permitRequestId &&
            navigationId === this.navigationId &&
            loading &&
            !appId &&
            this.needsAppId(worksheetId, rowId)
          ) {
            this.navigate(worksheetId, rowId);
          }
        });
      })
      .catch(() => {
        if (requestId === this.permitRequestId) {
          this.setState({ loadingSwitchPermit: false, switchPermitFailed: true });
        }
      });
  };

  override componentDidUpdate(prevProps: WorksheetRowLandProps) {
    if (shallowEqual(prevProps, this.props)) return;
    const { appId, worksheetId, rowId, viewId } = this.props.match.params;
    const previous = prevProps.match.params;
    const sameLookup = appId === previous.appId && worksheetId === previous.worksheetId && rowId === previous.rowId;
    const resolvedAppId = md.global.Account.isPortal ? md.global.Account.appId : appId;
    const permitChanged = resolvedAppId !== this.state.appId || worksheetId !== this.state.worksheetId;
    if (sameLookup && viewId === previous.viewId && !permitChanged) return;
    if (!sameLookup || permitChanged) this.navigationId++;
    if (permitChanged) {
      this.permitRequestId++;
      this.setState(
        {
          appId: resolvedAppId,
          worksheetId,
          rowId,
          viewId,
          loading: !resolvedAppId,
          loadingSwitchPermit: true,
          switchPermitFailed: false,
          sheetSwitchPermit: [],
        },
        () => this.loadSwitchPermit(),
      );
    } else {
      this.setState({ appId: resolvedAppId, worksheetId, rowId, viewId, loading: !resolvedAppId });
    }
    if (!sameLookup && this.needsAppId(worksheetId, rowId)) {
      this.navigate(worksheetId, rowId);
    }
  }

  override componentWillUnmount() {
    this.unmounted = true;
    this.navigationId++;
    this.permitRequestId++;
  }

  private needsAppId(worksheetId: string, rowId: string) {
    const params = this.props.match.params;
    return (
      !this.unmounted &&
      !md.global.Account.isPortal &&
      !params.appId &&
      params.worksheetId === worksheetId &&
      params.rowId === rowId
    );
  }

  navigate(worksheetId: string, rowId: string) {
    const navigationId = ++this.navigationId;
    homeAppAjax
      .getAppSimpleInfo({ workSheetId: worksheetId })
      .then(data => {
        if (data?.appId && navigationId === this.navigationId && this.needsAppId(worksheetId, rowId)) {
          navigateTo(`/app/${data.appId}/${worksheetId}/row/${rowId}${location.search || ''}`, true);
        }
      })
      .catch(() => {});
  }
  override render() {
    const { loading, worksheetId, rowId, appId, viewId, loadingSwitchPermit, switchPermitFailed, landRightComp } =
      this.state;
    const { appPkg } = this.props;
    const { fixed, permissionType, pcDisplay, projectId } = appPkg;
    const isAuthorityApp = canEditApp(permissionType);
    return (
      <div className={cx('worksheetRowLand', { hasLandRightComp: !!landRightComp })}>
        {switchPermitFailed ? (
          <div className="workSheetRecordInfo">
            <button type="button" onClick={() => this.loadSwitchPermit(this.navigationId === 0)}>
              {_l('加载失败，点击重试')}
            </button>
          </div>
        ) : loading || loadingSwitchPermit || _.isEmpty(appPkg) ? (
          <div className="workSheetRecordInfo">
            <LoadDiv className="mTop32" />
          </div>
        ) : (fixed || pcDisplay) && !isAuthorityApp ? (
          <FixedContent showLeftSkeleton={false} appPkg={appPkg} isNoPublish={pcDisplay} />
        ) : (
          <RecordInfoWrapper
            isWorksheetRowLand
            sheetSwitchPermit={this.state.sheetSwitchPermit}
            notDialog
            from={2}
            appId={appId}
            worksheetId={worksheetId}
            projectId={projectId}
            viewId={viewId}
            recordId={rowId}
            hideRecordInfo={() => navigateTo(worksheetId ? `/worksheet/${worksheetId}` : `/app/${appId}`)}
            setLandRightComp={(comp: ReactNode) => {
              this.setState({ landRightComp: comp });
            }}
          />
        )}
        {landRightComp && <div className="landRightComp">{landRightComp}</div>}
      </div>
    );
  }
}

export default withRouter(
  connect((state: RootState) => {
    return {
      appPkg: state.appPkg,
    };
  })(WorksheetRowLand),
);
