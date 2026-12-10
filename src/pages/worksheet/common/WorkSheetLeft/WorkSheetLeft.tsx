import { Component, Fragment } from 'react';
import { shallowEqual } from 'react-redux';
import { connect } from 'react-redux';
import { bindActionCreators } from 'redux';
import { DndProvider } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import cx from 'classnames';
import _ from 'lodash';
import PropTypes from 'prop-types';
import { Icon, ScrollView, Skeleton } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import * as sheetListActions from 'src/pages/worksheet/redux/actions/sheetList';
import type { RootState } from 'src/redux/types';
import { getAppFeaturesVisible } from 'src/utils/common';
import CreateAppItem from './CreateAppItem';
import { NavTailDropZone } from './Drag';
import WorkSheetGroup from './WorkSheetGroup';
import WorkSheetItem from './WorkSheetItem';
import './WorkSheetLeft.less';

function getProjectfoldedFromStorage() {
  let result = {};
  const storageStr = window.localStorage.getItem(`worksheet_left_projectfolded_${md.global.Account.accountId}`);

  if (!storageStr) {
    return result;
  }

  try {
    result = JSON.parse(storageStr);
  } catch (err) {
    console.log(err);
    return {};
  }

  return result;
}

class WorkSheetLeft extends Component<any, any> {
  static override propTypes = {
    worksheetId: PropTypes.string,
    sheetListActions: PropTypes.object,
    sheetList: PropTypes.array,
    activeSheetId: PropTypes.string,
  };
  constructor(props: ApiPayload) {
    super(props);
    this.state = {
      projectFolded: getProjectfoldedFromStorage(),
    };
  }
  override componentDidMount() {
    this.getSheetList(this.props);
  }
  override componentWillUnmount() {
    this.props['sheetListActions'].updateSheetListLoading(true);
    this.props['sheetListActions'].clearSheetList();
  }

  override componentDidUpdate(prevProps: typeof this.props) {
    if (!shallowEqual(prevProps, this.props)) {
      if (this.props['groupId'] !== prevProps['groupId']) {
        this.getSheetList(this.props);
      }

      if (!_.isEqual(this.props['groupData'], prevProps['groupData'])) {
        this.getSheetList(this.props);
      }
    }
  }
  getSheetList = (props: ApiPayload) => {
    const { appId, groupId, groupData } = props || this.props;

    if (groupData) {
      this.props['sheetListActions'].updateSheetList(groupData);
      this.props['sheetListActions'].updateSheetListLoading(false);
    } else if (appId && groupId) {
      this.props['sheetListActions'].getSheetList({
        appId,
        appSectionId: groupId,
      });
    }
  };
  get data() {
    const { data, isCharge, appPkg } = this.props;
    const sheetList = Array.isArray(data) ? data : [];
    const isOperation = appPkg.permissionType === 2;
    const filterEmptyAppItem =
      isCharge || isOperation ? () => true : (item: { type?: ApiPayload; items?: ApiPayload }) => !(item.type === 2 && _.isEmpty(item.items));
    return (isCharge || isOperation) && appPkg.viewHideNavi
      ? sheetList
      : sheetList.filter(item => [1, 4].includes(item.status) && !item.navigateHide).filter(filterEmptyAppItem);
  }
  renderSheetAppItem(item: { type?: ApiPayload; workSheetId?: ApiPayload }, workSheetItemProps: ApiPayload, index: number) {
    const { groupId, firstGroupIndex } = this.props;
    const isAppItem = item.type !== 2;
    const Wrap = isAppItem ? WorkSheetItem : WorkSheetGroup;
    // 这几个字段原来是直接写在 item 上的，而 item 就是 redux 里 sheetList.data 的元素，
    // 等于在 render 期间改 store。redux 3 的 createStore 默默容忍，迁到 RTK
    // configureStore 之后默认带上 immutableStateInvariantMiddleware，而它是【抛错】不是警告：
    //   A state mutation was detected between dispatches, in the path 'sheetList.data.0.layerIndex'
    // 于是打开任何一个应用，整个页头/左栏就被 ErrorBoundary 接住，变成
    // 「程序错误，请刷新页面重试」—— 报错信息里不含 antd 字样，很容易误判成组件库的锅。
    // 注意这两个检查只在非 production 生效，所以线上构建不受影响，坏的只有本地 dev。
    //
    // 改成复制一份：同目录 WorkSheetGroup.renderGroupItems 本来就是这么写的。
    // 下游这几个字段全部经 appItem 这个 prop 往下传（WorkSheetItem → Drag，
    // Drag 的 useDrag payload 也是 { appItem }，drop 里的 current/target 同样取自它），
    // 没有任何地方从 store 回读，所以复制不改变行为。
    return (
      <Wrap
        key={item.workSheetId}
        appItem={{ ...item, layerIndex: 1, isAppItem, parentId: groupId, index, firstGroupIndex }}
        {...workSheetItemProps}
      />
    );
  }
  renderContent(data: ApiPayload) {
    const { worksheetId, isCharge, appPkg, secondLevelGroup = false } = this.props;
    const { appId, projectId, groupId, sheetListActions } = this.props;
    const Wrap = secondLevelGroup ? Fragment : ScrollView;
    const isUnfold = appPkg.currentPcNaviStyle === 0 ? this.props['isUnfold'] : true;
    const workSheetItemProps = {
      appId,
      groupId,
      sheetList: data,
      activeSheetId: worksheetId,
      sheetListActions,
      isCharge,
      sheetListVisible: isUnfold,
      appPkg,
      projectId,
    };
    return (
      <Fragment>
        <div className="flex flexColumn overflowHidden">
          <Wrap>
            <DndProvider key="navigationList" context={window} backend={HTML5Backend}>
              {secondLevelGroup ? (
                data.map((item: ApiPayload, index: number) => this.renderSheetAppItem(item, workSheetItemProps, index))
              ) : (
                <div className="workSheetLeftScrollBody flexColumn">
                  {data.map((item: ApiPayload, index: number) => this.renderSheetAppItem(item, workSheetItemProps, index))}
                  <CreateAppItem
                    isCharge={isCharge}
                    isUnfold={isUnfold}
                    projectId={projectId}
                    appId={appId}
                    groupId={groupId}
                    sheetListActions={sheetListActions}
                    getSheetList={this.getSheetList}
                    appPkg={appPkg}
                  />
                  {isCharge && data.length > 0 && (
                    <NavTailDropZone
                      appPkg={appPkg}
                      isCharge={isCharge}
                      acceptLayer={1}
                      parentId={groupId}
                      lastItem={{
                        ...data[data.length - 1],
                        layerIndex: 1,
                        isAppItem: data[data.length - 1].type !== 2,
                        parentId: groupId,
                        index: data.length - 1,
                      }}
                    />
                  )}
                </div>
              )}
            </DndProvider>
          </Wrap>
        </div>
        {!secondLevelGroup && (
          <div className="unfoldWrap TxtRight">
            <Tooltip title={isUnfold ? _l('收起导航') : _l('展开导航')}>
              <Icon
                icon={isUnfold ? 'menu_left' : 'menu_right'}
                className="Font20 textTertiary pointer unfoldIcon"
                onClick={() => {
                  safeLocalStorageSetItem('sheetListIsUnfold', String(!isUnfold));
                  sheetListActions.updateSheetListIsUnfold(!isUnfold);
                }}
              />
            </Tooltip>
          </div>
        )}
      </Fragment>
    );
  }
  override render() {
    const { loading, isUnfold, secondLevelGroup = false, appPkg, style } = this.props;
    const { data } = this;

    // 获取url参数
    const { ln } = getAppFeaturesVisible();

    return (
      <div
        style={style}
        className={cx('workSheetLeft flexRow', {
          workSheetLeftHide: appPkg.currentPcNaviStyle === 0 ? !isUnfold && ln : false,
          hide: !ln,
        })}
      >
        {secondLevelGroup ? (
          this.renderContent(data)
        ) : loading || _.isEmpty(data) ? (
          <Skeleton active={true} />
        ) : (
          this.renderContent(data)
        )}
      </div>
    );
  }
}

const mapDispatchToProps = (dispatch: ApiPayload) => ({
  sheetListActions: bindActionCreators(sheetListActions, dispatch),
  dispatch,
});

const mapStateToProps = (state: RootState) => ({
  data: state.sheetList.data,
  loading: state.sheetList.loading,
  isUnfold: state.sheetList.isUnfold,
});

export default connect(mapStateToProps, mapDispatchToProps)(WorkSheetLeft);
