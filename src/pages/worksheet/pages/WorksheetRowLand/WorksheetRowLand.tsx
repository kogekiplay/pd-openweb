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
  sheetSwitchPermit: HapApi.MD.Entity.Worksheet.SwitchPermitModel[];
  landRightComp?: ReactNode;
}

class WorksheetRowLand extends Component<WorksheetRowLandProps, WorksheetRowLandState> {
  private navigationId = 0;
  private unmounted = false;

  constructor(props: WorksheetRowLandProps) {
    super(props);
    const { match } = this.props;
    const { appId } = match.params;
    this.state = {
      loading: !appId,
      worksheetId: match.params.worksheetId,
      rowId: match.params.rowId,
      appId: md.global.Account.isPortal ? md.global.Account.appId : appId,
      viewId: match.params.viewId,
      sheetSwitchPermit: [],
      loadingSwitchPermit: true,
    };
  }
  override componentDidMount() {
    this.unmounted = false;
    const { loading, appId, worksheetId, rowId } = this.state;
    const navigationId = this.navigationId;
    worksheetAjax
      .getSwitchPermit({ appId, worksheetId })
      .then(res => {
        if (this.unmounted) return;
        this.setState({ loadingSwitchPermit: false, sheetSwitchPermit: res }, () => {
          if (navigationId === this.navigationId && loading && !appId && this.needsAppId(worksheetId, rowId)) {
            this.navigate(worksheetId, rowId);
          }
        });
      })
      .catch(() => {});
  }

  override componentDidUpdate(prevProps: WorksheetRowLandProps) {
    if (shallowEqual(prevProps, this.props)) return;
    const { appId, worksheetId, rowId, viewId } = this.props.match.params;
    const previous = prevProps.match.params;
    const sameLookup = appId === previous.appId && worksheetId === previous.worksheetId && rowId === previous.rowId;
    if (sameLookup && viewId === previous.viewId) return;

    const resolvedAppId = md.global.Account.isPortal ? md.global.Account.appId : appId;
    if (!sameLookup) this.navigationId++;
    this.setState({ appId: resolvedAppId, worksheetId, rowId, viewId, loading: !resolvedAppId });
    if (!sameLookup && this.needsAppId(worksheetId, rowId)) {
      this.navigate(worksheetId, rowId);
    }
  }

  override componentWillUnmount() {
    this.unmounted = true;
    this.navigationId++;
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
    const { loading, worksheetId, rowId, appId, viewId, loadingSwitchPermit, landRightComp } = this.state;
    const { appPkg } = this.props;
    const { fixed, permissionType, pcDisplay, projectId } = appPkg;
    const isAuthorityApp = canEditApp(permissionType);
    return (
      <div className={cx('worksheetRowLand', { hasLandRightComp: !!landRightComp })}>
        {loading || loadingSwitchPermit || _.isEmpty(appPkg) ? (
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
