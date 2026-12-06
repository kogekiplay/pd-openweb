import React from 'react';
import Trigger from '@rc-component/trigger';
import cx from 'classnames';
import _ from 'lodash';
import PropTypes from 'prop-types';
import styled from 'styled-components';
import { v4 as uuidv4 } from 'uuid';
import { LoadDiv } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import GroupController from 'src/api/group';
import UserController from 'src/api/user';
import DepartmentFullName from 'src/components/UserInfoComponents/DepartmentFullName';
import UserBaseProfile from 'src/components/UserInfoComponents/UserBaseProfile.jsx';
import { maskValue } from 'src/pages/Admin/security/account/utils';
import PersonalStatus from 'src/pages/chat/components/MyStatus/PersonalStatus';
import { browserIsMobile, getPathWithoutSubPath, pathCompletion } from 'src/utils/common';
import copy from 'src/utils/copyToClipboard';
import { EnlargeImage } from './EnlargeImage';
import placements from './placements';
import './css/userCard.less';

const USER_STATUS = {
  DEFAULT: 0, // 辅助
  NORMAL: 1, // 正常
  LOGOFF: 2, // 注销
  INACTIVE: 3, // 未激活
  REMOVED: 4, // 已删除
};

const CardContentBoxWrap = styled.div`
  position: relative;
  box-shadow: var(--shadow-lg);
  border-radius: var(--radius-sm);
  background: var(--color-background-card);

  .arrowBoxUserCard {
    position: absolute;
    display: inline-block;
    width: 16px;
    height: 10px;
  }
  .arrowBoxUserCard.arrowTop {
    top: -8px;
  }
  .arrowBoxUserCard .arrow {
    border: 8px transparent solid;
    display: inline-block;
    vertical-align: top;
  }

  .cardContent {
    padding: var(--space-4) var(--space-4) var(--space-4) var(--space-4);
    > .TxtCenter {
      margin: 0 !important;
      padding: 0 0 10px;
    }
  }

  .cardContent-wrapper {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    justify-content: center;
  }
`;

const BusinessCardWrap = styled.div`
  .cardHeader {
    align-items: center;
  }
  .imgLink {
    .avatar {
      width: 44px;
      height: 44px;
      cursor: zoom-in;
    }
    &:hover {
      text-decoration: none;
    }
  }
  .name {
    color: var(--color-text-primary);
    font-weight: bold;
    font-size: 15px;
    width: 170px;
    display: inline-block;
    vertical-align: top;
    margin-top: 3px;
    &:hover {
      text-decoration: none;
    }
  }

  .smallEarth {
    color: var(--color-text-disabled) !important;
  }

  .cardContentTag {
    display: inline-block;
    padding: 0 5px;
    color: var(--color-text-secondary);
    width: unset;
    height: 19px;
    line-height: 19px;
    background: var(--color-background-disabled);
    border-radius: var(--radius-sm);
    margin-bottom: var(--space-2);
  }

  .cardContent-wrapper {
    position: relative;
  }

  .cardContentDesc {
    max-height: 300px;
    overflow-x: hidden;
    overflow-y: auto;
    margin: 0 -16px 0 0;
  }

  .overflow_ellipsis_line2 {
    overflow: hidden;
    text-overflow: ellipsis;
    display: -webkit-box !important;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
  }
`;

const DisplayFieldForNameInfo: Record<number, string> = {
  51: 'currentDepartmentName',
  52: 'currentDepartmentFullName',
  53: 'currentJobTitleName',
  54: 'currentJobNumber',
  55: 'mobilePhone',
  56: 'mobilePhone',
  57: 'email',
  58: 'email',
  59: 'currentWorkPhone',
  60: 'currentWorkSiteName',
};

class UserCard extends React.Component<any, any> {
  declare promise: ApiResult | undefined;
  /** document mousedown 监听器；真实 DOM 事件（原生 MouseEvent） */
  declare outsideMouseDownHandler: ((event: MouseEvent) => void) | null | undefined;
  /** 首次打开后保持渲染 popup 的标记 */
  declare haveOpened: boolean | undefined;

  static override propTypes = {
    projectId: PropTypes.string,
    appId: PropTypes.string,
    sourceId: PropTypes.string,
    type: PropTypes.number,
    disabled: PropTypes.bool,
    chatButton: PropTypes.bool, // 是否显示发消息按钮
    newPageChat: PropTypes.bool, // 新页面打开 chat
    isFromDepartureList: PropTypes.bool, // 是否来自离职列表
  };
  static defaultProps = {
    type: 1, // 1 人员 2 群组 3 通用`小秘书` 4 `任务 文件夹 群组 小秘书`
    chatButton: true,
    isFromDepartureList: false,
  };

  constructor(props) {
    super(props);

    this.state = {
      isLoading: false,
      isSourceValid: true,
      visible: props.visible,
      data: {},
      appId: props.appId,
      isMobile: browserIsMobile(),
      wrapKey: uuidv4(),
      preSourceId: props.sourceId,
      enlargeImageVisible: false,
    };
  }

  override componentDidMount() {
    if (this.state.visible) {
      this.fetchData();
      this.addOutsideMouseDownListener();
    }
  }

  override componentDidUpdate(prevProps, prevState) {
    const { data, preSourceId, visible, enlargeImageVisible } = this.state;

    if (
      (!prevState.visible && visible && _.isEmpty(data)) ||
      (this.props.sourceId && preSourceId && this.props.sourceId !== preSourceId && !prevState.visible && visible)
    ) {
      this.fetchData();
    }

    if (prevProps.disabled !== this.props.disabled && visible) {
      this.setState({ visible: false });
    }

    if (visible && !enlargeImageVisible) {
      this.addOutsideMouseDownListener();
    } else {
      this.removeOutsideMouseDownListener();
    }
  }

  override componentWillUnmount() {
    this.removeOutsideMouseDownListener();
  }

  addOutsideMouseDownListener = () => {
    if (this.outsideMouseDownHandler) return;

    this.outsideMouseDownHandler = event => {
      const { visible, enlargeImageVisible } = this.state;

      if (!visible || enlargeImageVisible) return;

      const target = event.target;
      // rc-trigger 5 是 getRootDomNode() / getPopupDomNode() 两个方法；
      // 继任的 @rc-component/trigger 改成 nativeElement / popupElement 两个属性
      //（es/index.js:285 的 useImperativeHandle）。
      // 原来的三元守卫不报错，但迁移后两个方法都不存在，rootNode / popupNode 恒为
      // undefined —— 下面那个「点在卡片里就不关」的判断随之恒为假，
      // 表现是【点卡片内部也会把卡片关掉】，且不报任何错。
      const rootNode = this.triggerRef?.nativeElement;
      const popupNode = this.triggerRef?.popupElement;

      if ((rootNode && rootNode.contains(target)) || (popupNode && popupNode.contains(target))) {
        return;
      }

      this.closeCard();
    };

    document.addEventListener('mousedown', this.outsideMouseDownHandler);
  };

  removeOutsideMouseDownListener = () => {
    if (!this.outsideMouseDownHandler) return;

    document.removeEventListener('mousedown', this.outsideMouseDownHandler);
    this.outsideMouseDownHandler = null;
  };

  closeCard = () => {
    this.setState({ visible: false, wrapKey: uuidv4() });

    if (this.props.onClose) {
      this.props.onClose();
    }
  };

  changePopupVisible = (visible: boolean) => {
    if (visible) {
      this.setState({ visible });
      return;
    }

    this.closeCard();
  };

  setEnlargeImageVisible = (enlargeImageVisible: boolean) => {
    if (this.state.enlargeImageVisible === enlargeImageVisible) return;

    this.setState({ enlargeImageVisible });
  };

  handleEnlargeImageMouseDown = (e: React.MouseEvent | React.TouchEvent) => {
    e.stopPropagation();

    if (this.triggerRef && this.triggerRef.onPopupMouseDown) {
      this.triggerRef.onPopupMouseDown(e);
    }
  };

  renderEnlargeImage() {
    const { data, enlargeImageVisible } = this.state;

    if (!enlargeImageVisible || !data.avatar) return null;

    return (
      <span
        onMouseDownCapture={this.handleEnlargeImageMouseDown}
        onTouchStartCapture={this.handleEnlargeImageMouseDown}
        onClick={e => e.stopPropagation()}
      >
        <EnlargeImage url={data.avatar} onCancel={() => this.setEnlargeImageVisible(false)} />
      </span>
    );
  }

  formatData = result => {
    const { type, sourceId = '', accountId, groupId } = this.props;
    const id = (type === 1 ? accountId : groupId) || sourceId;

    const status = type === 1 ? result.accountStatus : null;

    return {
      ...result,
      detail_closed: result.accountStatus == 2,
      sameProjectIds: result.sameProjectIds || [],
      status,
      groupName: type === 2 ? result.name : null,
      [type === 1 ? 'accountId' : 'groupId']: result[type === 1 ? 'accountId' : 'groupId'] || id,
      avatar:
        result.avatar === 'defaultnill.png'
          ? 'https://p1.mingdaoyun.cn/UserAvatar/default.png?imageView2/1/w/100/h/100/q/90'
          : result.avatar,
    };
  };

  fetchData(refresh = false) {
    const { sourceId = '', disabled, accountId, groupId, type, projectId } = this.props;
    const { isMobile } = this.state;
    const id = (type === 1 ? accountId : groupId) || sourceId;
    const pathname = getPathWithoutSubPath(location.pathname);
    const isPublic = pathname.startsWith('/public/') || pathname.startsWith('/app/lib/');

    if (isMobile || disabled || !id || isPublic || !md.global.Account.accountId) return;

    this.setState({
      isLoading: true,
      isSourceValid: true,
      preSourceId: sourceId,
    });

    this.promise =
      type === 1
        ? UserController.getAccountBaseInfo({
            accountId: id,
            appId: sourceId.includes('#') ? this.state.appId : undefined,
            refresh: refresh,
            onProjectId: sourceId.includes('#') ? undefined : projectId,
          })
        : GroupController.getGroupCardInfo({
            groupId: id,
          });

    this.promise.then(result => {
      if (result) {
        this.setState({
          isLoading: false,
          data: {
            ...this.props.data,
            ...this.formatData(result),
          },
        });
      } else {
        this.setState({ isSourceValid: false });
      }
    });
  }

  getPopupNode() {
    const { operation, sourceId, accountId, groupId } = this.props;
    const { isLoading, visible, data } = this.state;
    this.haveOpened = this.haveOpened || visible;

    if (!this.haveOpened) return <div />;
    const isSecret = !sourceId && !accountId && !groupId;

    return (
      <CardContentBoxWrap className="cardContentBox" onClick={(e: React.MouseEvent) => e.stopPropagation()}>
        <div className="cardContent">
          {isLoading || (_.isEmpty(data) && !isSecret) ? <LoadDiv /> : this.renderContent()}
        </div>
        {!!operation && <div className="userOperatorCon">{operation}</div>}
        <span className="arrowBoxUserCard">
          <span className="arrow" />
        </span>
        {this.renderEnlargeImage()}
      </CardContentBoxWrap>
    );
  }

  renderInfo(infos) {
    const isPortal = (this.props.sourceId || '').includes('#');

    if (!isPortal) return null;

    return infos.map(item => (
      <div
        className="itemInfo flexRow LineHeight30"
        key={`userCard-contentItem-${this.props.sourceId || ''}-${item.value}`}
      >
        <div className="textSecondary mRight8">{item.key}</div>
        <div className="flex ellipsis mRight5">{item.value}</div>
      </div>
    ));
  }

  getUserLink = () => {
    const { sourceId = '', type } = this.props;
    const { data } = this.state;
    const isPortal = _.includes(sourceId, '#');

    return data.status === USER_STATUS.INACTIVE ||
      md.global.Account.isPortal ||
      isPortal ||
      type !== 1 ||
      !data.isContact
      ? 'javascript:void(0);'
      : pathCompletion('/user_' + data.accountId);
  };

  openChat = () => {
    const { type, newPageChat } = this.props;
    const { data } = this.state;
    const isNewPageChat = _.isBoolean(newPageChat)
      ? newPageChat
      : document.querySelector('.mdModal.workSheetRecordInfo');

    this.setState({ visible: false });
    if (type !== 1 && type !== 2) return undefined;

    const id = type === 1 ? data.accountId : data.groupId;
    if (isNewPageChat) {
      window.open(pathCompletion(`/windowChat?id=${id}&type=${type}`));
      return undefined;
    }

    return Promise.all([import('src/redux/configureStore'), import('src/pages/chat/redux/actions')]).then(
      ([{ default: store }, { addUserSession, addGroupSession }]) => {
        if (type === 1) store.dispatch(addUserSession(id));
        else store.dispatch(addGroupSession(id));
      },
      () => alert(_l('加载失败，请重试'), 3),
    );
  };

  handleContentLoaded = () => {
    // 当异步内容加载完成后，强制 trigger 重新对齐位置。
    // 方法名在 rc-trigger 5 里叫 forcePopupAlign，继任的 @rc-component/trigger
    // 改成了 forceAlign（es/index.js:285）。这里外面那层 if 守住了不报错，
    // 但守卫恒为假 —— 迁移后这个「异步内容加载完再对齐」实际上【静默失效】了。
    this.triggerRef?.forceAlign?.();
  };

  renderContent() {
    const { type, sourceId = '', accountId, groupId, chatButton, projectId, isFromDepartureList } = this.props;
    const { data, isSourceValid } = this.state;
    const isPortal = _.includes(sourceId, '#');
    const url = this.getUserLink();
    const isSecret = !sourceId && !accountId && !groupId;
    const noInfo = md.global.Account.accountId.includes('#') && !isPortal;
    const notContact = type === 1 && !data.isContact;
    const isOutsourcing = type === 1 && !noInfo && projectId && !data.currentProjectName && !isPortal; // 外协

    if (!isSourceValid) {
      if (![1, 2].includes(type)) return null;
      const text = type === 1 ? _l('用户') : data && data.isPost === false ? _l('聊天') : _l('群组');
      return <div className="textPlaceholder pLeft15 pBottom15">{_l('未找到此%0', text)}</div>;
    } else {
      if (isSecret) {
        return (
          <BusinessCardWrap className="cardHeader BusinessCard flexRow">
            <span className="imgLink">
              <img
                src={`${md.global.FileStoreConfig.pictureHost}/UserAvatar/littleSecretary.png`}
                className="circle avatar"
              />
            </span>

            <div className="cardContent-wrapper">
              <span className="name overflow_ellipsis mLeft12">{_l('企业小秘书')}</span>
            </div>
          </BusinessCardWrap>
        );
      }

      const portalValues = (data.portalValues || []).filter(l => l.value);
      const flag =
        isPortal || data.status === USER_STATUS.INACTIVE || type !== 1 || md.global.Account.isPortal || notContact;
      const hideChat = md.global.SysSettings.forbidSuites.includes('6');

      return (
        <BusinessCardWrap>
          <div className="cardHeader flexRow mBottom10">
            <div
              className="imgLink"
              onClick={e => {
                e.stopPropagation();
                this.setEnlargeImageVisible(true);
              }}
            >
              <img src={data.avatar} className="circle avatar" />
            </div>
            <div className="flex mLeft12 minWidth0">
              <a
                className={cx('name ellipsis bold', {
                  colorPrimary: flag,
                  hoverColorPrimary: !flag,
                })}
                target="_blank"
                href={url}
                title={type === 2 ? data.groupName : data.fullname}
                onClick={e => flag && e.preventDefault()}
              >
                {type === 2 ? data.groupName : data.fullname}
                {data.status === USER_STATUS.INACTIVE && <span className="icon-folder-public smallEarth mLeft8" />}
                {data.status === USER_STATUS.LOGOFF && <span className="mLeft3">{_l('账号已注销')}</span>}
              </a>
              {!isOutsourcing && data.displayFieldForName && data[DisplayFieldForNameInfo[data.displayFieldForName]] ? (
                <div className="textSecondary ellipsis w100">
                  {_.includes([56, 58], data.displayFieldForName) ? (
                    maskValue(
                      data[DisplayFieldForNameInfo[data.displayFieldForName]],
                      DisplayFieldForNameInfo[data.displayFieldForName],
                    )
                  ) : _.includes([51, 52], data.displayFieldForName) ? (
                    <DepartmentFullName noPath={true} projectId={projectId} departmentInfos={data.departmentInfos} /> // 名片层姓名下字段配置部门不显示全路径
                  ) : (
                    data[DisplayFieldForNameInfo[data.displayFieldForName]]
                  )}
                </div>
              ) : (!projectId && !isPortal) || isOutsourcing ? (
                <div className="textSecondary">{data.companyName}</div>
              ) : (
                ''
              )}
            </div>

            <div className="Font20">
              <Tooltip title={_l('复制ID')}>
                <span
                  className="Hand"
                  onClick={e => {
                    e.stopPropagation();
                    copy(type === 2 ? data.groupId : data.accountId);
                    alert(_l('复制成功'));
                  }}
                >
                  <span className="actionButton icon-ID hoverColorPrimary textTertiary" />
                </span>
              </Tooltip>
              <Tooltip title={_l('刷新')}>
                <span
                  className="Hand"
                  onClick={e => {
                    e.stopPropagation();
                    this.fetchData(true);
                  }}
                >
                  <span className="actionButton icon-task-later hoverColorPrimary textTertiary mLeft10" />
                </span>
              </Tooltip>
              {data.status === USER_STATUS.NORMAL &&
                md.global.Account &&
                ![md.global.Account.accountId, 'user-workflow'].includes(data.accountId) &&
                !md.global.Account.isPortal &&
                !isPortal &&
                chatButton &&
                (isFromDepartureList ? true : !notContact) &&
                !hideChat && (
                  <Tooltip title={_l('发消息')}>
                    <span className="Hand mLeft10" onClick={this.openChat}>
                      <span className="actionButton icon-chat-session colorPrimary" />
                    </span>
                  </Tooltip>
                )}
            </div>
          </div>
          {data.onStatusOption ? (
            <PersonalStatus className="mBottom8 fitContent" onStatusOption={data.onStatusOption} />
          ) : null}
          {isOutsourcing && <div className="cardContentTag">{_l('外协')}</div>}
          <div className="cardContent-wrapper">
            <div className="cardContentDesc userCard">
              <UserBaseProfile
                className="noBorder pBottom0 mLeft2"
                infoWrapClassName="flexColumn"
                isCard={true}
                projects={[]}
                currentUserProject={data.project || { projectId }}
                userInfo={data}
                updateUserInfo={data => this.setState({ data })}
                onContentLoaded={this.handleContentLoaded}
              />
              {this.renderInfo(portalValues)}
            </div>
          </div>
        </BusinessCardWrap>
      );
    }
  }

  override render() {
    const { isMobile, visible, wrapKey, enlargeImageVisible } = this.state;
    const { className, disabled } = this.props;
    const isPublic = location.pathname.includes('/public/') || location.href.includes('#publicapp');

    const props = {
      popupClassName: cx('userCardSite', className),
      popup: this.getPopupNode(),
      popupVisible: visible,
      action: ['hover'],
      builtinPlacements: placements,
      popupPlacement: 'topLeft',
      autoDestroy: true,
      getPopupContainer: () => document.body,
      mouseEnterDelay: 0.1,
      mouseLeaveDelay: 0.3,
      popupAlign: {
        points: ['tr', 'br'],
        offset: [0, 0],
        overflow: { adjustX: true, adjustY: true },
      },
      onPopupVisibleChange: (visible: boolean) => {
        if (!visible && enlargeImageVisible) {
          return;
        }

        this.changePopupVisible(visible);
      },
      zIndex: 10002,
    };

    if (isMobile || disabled || isPublic || !md.global.Account.accountId) return this.props.children;

    return (
      <Trigger
        key={wrapKey}
        ref={ele => {
          this.triggerRef = ele;
        }}
        {...props}
      >
        {this.props.children}
      </Trigger>
    );
  }
}

export default UserCard;
