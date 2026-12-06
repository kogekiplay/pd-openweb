import { Component, Fragment } from 'react';
import { shallowEqual } from 'react-redux';
import { connect } from 'react-redux';
import { bindActionCreators } from 'redux';
import { SpinLoading } from 'antd-mobile';
import cx from 'classnames';
import _ from 'lodash';
import { Icon } from 'ming-ui';
import FixedPage from 'mobile/App/FixedPage.jsx';
import { permitList } from 'src/pages/FormSet/config.js';
import { isOpenPermit } from 'src/pages/FormSet/util.js';
import { addNewRecord } from 'src/pages/worksheet/redux/actions';
import type { RootState } from 'src/redux/types';
import { calendarPairs } from 'src/utils/advancedSettingBoundary';
import { getRequest } from 'src/utils/common';
import { getAdvanceSetting } from 'src/utils/control';
import { mdAppResponse } from 'src/utils/project';
import withRouter from '../../../router/withRouter';
import AppPermissions from '../components/AppPermissions';
import * as actions from './redux/actions';
import State from './State';
import alreadyDelete from './State/assets/alreadyDelete.png';
import View from './View';
import './index.less';

type RouteParams = {
  appId: string;
  groupId: string;
  worksheetId: string;
  viewId: string;
};
type ViewInfo = { viewId?: string | undefined; viewType?: number | undefined; navGroup?: unknown };
type RecordListProps = Record<string, any> & {
  match: { params: RouteParams };
  updateFilterControls: typeof actions.updateFilterControls;
  changeMobileGroupFilters: typeof actions.changeMobileGroupFilters;
  updateFilters: typeof actions.updateFilters;
  updateBase: typeof actions.updateBase;
  loadWorksheet: typeof actions.loadWorksheet;
  emptySheetRows: typeof actions.emptySheetRows;
  emptySheetControls: typeof actions.emptySheetControls;
  resetSheetView: typeof actions.resetSheetView;
  changeBatchOptVisible: typeof actions.changeBatchOptVisible;
};

let RecordList = class RecordList extends Component<RecordListProps, any> {
  constructor(props: RecordListProps) {
    super(props);
    this.state = {
      previewRecordId: undefined,
      tempViewIdForRecordInfo: undefined,
    };
  }

  override componentDidMount() {
    const { getFilters } = getRequest();

    if (getFilters === 'true') {
      mdAppResponse({
        sessionId: 'Filter test session',
        type: 'getFilters',
      }).then(data => {
        const { value = [] } = data;
        this.props.updateFilterControls(value);
        this.getApp(this.props);
      });
    } else {
      this.props.changeMobileGroupFilters([]);
      this.getApp(this.props);

      if (_.get(this.props, ['filters', 'visible'])) {
        (this.props.updateFilters as unknown as (filters: { visible: boolean }) => void)({
          visible: false,
        });
      }
    }
  }

  getApp(props: RecordListProps) {
    const { params } = props.match;
    props.updateBase({
      appId: params.appId,
      groupId: params.groupId,
      worksheetId: params.worksheetId,
      viewId: params.viewId,
    });
    props.loadWorksheet();
  }

  override componentDidUpdate(prevProps: RecordListProps) {
    if (!shallowEqual(prevProps, this.props)) {
      const { params: newParams } = this.props.match;
      const { params } = prevProps.match;

      if (newParams.viewId !== params.viewId) {
        prevProps.updateBase({
          viewId: newParams.viewId,
        });
        prevProps.resetSheetView();
      }

      if (newParams.worksheetId !== params.worksheetId) {
        prevProps.emptySheetRows();
        prevProps.emptySheetControls();
        this.getApp(this.props);
      }
    }
  }

  override componentWillUnmount() {
    this.props.emptySheetControls();
  }

  sheetViewOpenRecord = (recordId: string, viewId: string) => {
    this.setState({
      previewRecordId: recordId,
      tempViewIdForRecordInfo: viewId,
    });
  };
  setCache = (params: Pick<RouteParams, 'worksheetId' | 'viewId'>) => {
    const { worksheetId, viewId } = params;
    safeLocalStorageSetItem(`mobileViewSheet-${worksheetId}`, viewId);
  };
  handleChangeView = (view: { viewId: string }) => {
    const { now } = this.props;

    if (now) {
      this.props.updateBase({
        viewId: view.viewId,
      });
      this.props.resetSheetView();
    }
  };

  renderContent() {
    const { base, worksheetInfo, sheetSwitchPermit, match, batchOptVisible, appDetail } = this.props;
    const { viewId } = base;
    const { detail } = appDetail;
    const { appNaviStyle } = detail;
    let views = worksheetInfo.views.filter(
      (v: ViewInfo) => _.get(v, 'advancedSetting.showhide') !== 'hide' && _.get(v, 'advancedSetting.showhide') !== 'spc&happ',
    );
    const view =
      _.find(views, {
        viewId,
      }) ||
      (!viewId && views[0]) ||
      {};
    const { params } = match;
    let { begindate = '', enddate = '', calendarcids: rawCalendarCids = '[]' } = getAdvanceSetting(view);

    let calendarcids = calendarPairs(rawCalendarCids);

    if (calendarcids.length <= 0) {
      calendarcids = [
        {
          begin: begindate,
          end: enddate,
        },
      ]; //兼容老数据
    }

    const canDelete = isOpenPermit(permitList.delete, sheetSwitchPermit, view.viewId);
    const showCusTomBtn = isOpenPermit(permitList.execute, sheetSwitchPermit, view.viewId);

    if (_.isEmpty(views)) {
      return (
        <div className="flexColumn h100 justifyContentCenter alignItemsCenter Font16 textTertiary">
          <img
            style={{
              width: 70,
            }}
            src={alreadyDelete}
          />
          {_l('视图已隐藏')}
        </div>
      );
    }

    return (
      <Fragment>
        <div
          className={cx('flexColumn w100 h100', {
            portalWrapHeight: md.global.Account.isPortal && appNaviStyle === 2,
          })}
        >
          <View view={view} key={worksheetInfo.worksheetId} routerParams={params} />
          {!window.isMingDaoApp &&
            !_.get(window, 'shareState.shareId') &&
            (canDelete || showCusTomBtn) &&
            view.viewType === 0 &&
            !batchOptVisible &&
            _.isEmpty(view.navGroup) && (
              <div
                className={cx('batchOperation', {
                  bottom70: appNaviStyle === 2 && location.href.includes('mobile/app'),
                })}
                onClick={() => this.props.changeBatchOptVisible(true)}
              >
                <Icon icon={'done_all'} className="Font24" />
              </div>
            )}
        </div>
      </Fragment>
    );
  }

  override render() {
    const { worksheetInfo, workSheetLoading, appDetail = {} } = this.props;
    const { detail = {}, appName } = appDetail;
    const { webMobileDisplay, appDisplay } = detail;
    const isNoPublish = window.isMingDaoApp ? appDisplay : webMobileDisplay;

    if (webMobileDisplay) {
      return (
        <div
          style={{
            background: 'var(--color-background-primary)',
            height: '100%',
          }}
        >
          <div className="flex WordBreak overflow_ellipsis pLeft20 pRight20 Height80">
            <span className="textPrimary Font24 LineHeight80 InlineBlock Bold">{appName}</span>
          </div>
          <FixedPage isNoPublish={isNoPublish} />
        </div>
      );
    }

    if (workSheetLoading) {
      return (
        <div className="flexRow justifyContentCenter alignItemsCenter h100">
          <SpinLoading color="primary" />
        </div>
      );
    }

    if (worksheetInfo.resultCode !== 1) {
      return <State type="sheet" />;
    }

    return (
      <div className="flexRow justifyContentCenter alignItemsCenter w100 relative h100">{this.renderContent()}</div>
    );
  }
};
RecordList = withRouter(AppPermissions(RecordList));
export default connect(
  (state: RootState) => ({
    ..._.pick(
      state.mobile,
      'base',
      'worksheetInfo',
      'sheetSwitchPermit',
      'currentSheetRows',
      'workSheetLoading',
      'filters',
      'worksheetControls',
      'appColor',
      'batchOptVisible',
      'isCharge',
      'appDetail',
    ),
    calendarview: state.sheet.calendarview,
  }),
  dispatch =>
    bindActionCreators(
      {
        ..._.pick(actions, [
          'updateBase',
          'loadWorksheet',
          'unshiftSheetRow',
          'resetSheetView',
          'emptySheetControls',
          'emptySheetRows',
          'updateFilters',
          'changeMobileGroupFilters',
          'changeBatchOptVisible',
          'updateFilterControls',
        ]),
        addNewRecord,
      },
      dispatch,
    ),
)(RecordList);
