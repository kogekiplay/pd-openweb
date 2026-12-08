import { Fragment, lazy, PureComponent, Suspense } from 'react';
import createRootWithAntdConfig from 'src/common/theme/createRootWithAntdConfig';
import { match } from 'path-to-regexp';
import styled from 'styled-components';
// 根入口把 `./default` 全部导出挂到 module.exports，`whiteList` 是同一对象（同 commentArea 批次说明）
import xss, { whiteList } from 'xss';
import { Icon, SvgIcon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import TaskCenterController from 'src/api/taskCenter';
import processAjax from 'src/pages/workflow/api/process';
import Emotion from 'src/components/emotion/emotion';
import { getPersonalDrawerTarget } from 'src/pages/chat/containers/SettingDrawer/personalDrawerTarget';
import { formatMsgDate } from 'src/pages/chat/utils';
import logDialog from 'src/pages/workflow/WorkflowSettings/History/components/logDialog';
import ErrorDialog from 'src/pages/worksheet/common/WorksheetBody/ImportDataFromExcel/ErrorDialog';
import { navigateTo } from 'src/router/navigateTo';
import { getRequest, pathCompletion } from 'src/utils/common';
import { isWorkflowNoticeRichText, sanitizeWorkflowNoticeHtml } from 'src/utils/core/sanitizeHtml';
import { addBehaviorLog, dateConvertToUserZone } from 'src/utils/project';
import { MSG_DONE_TEXT, MSGTYPES } from '../../constants';
import type { InboxItem } from '../../util';
import { formatInboxItem, linkifySanitizedHtml } from '../../util';
import Avatar from '../baseComponent/avatar';
import Star from '../baseComponent/star';

const Dot = styled.span`
  width: 4px;
  height: 4px;
  background: var(--color-border-tertiary);
  margin-left: 6px;
  margin-right: 6px;
  display: inline-block;
  vertical-align: middle;
  border-radius: 50%;
  margin-top: -2px;
`;
const Done = styled.span`
  color: var(--color-success-text);
  display: inline-flex;
  align-items: center;
`;
const LoadableExecDialog = lazy(() => import('src/pages/workflow/components/ExecDialog'));
const LoadableAddressBook = lazy(() => import('src/pages/chat/lib/addressBook'));

const removeWebUrlPrefix = (href: string | undefined) => {
  const url = (href || '').toLocaleLowerCase();
  const webUrl = (md.global.Config.WebUrl || '').toLocaleLowerCase().replace(/\/+$/, '');

  if (!webUrl || !url.startsWith(webUrl)) return url;

  return url.slice(webUrl.length) || '/';
};

const getInboxPersonalDrawerTarget = (href: string | undefined) => {
  const base = globalThis.location?.href;
  if (!base) return undefined;

  let personalUrl: URL;
  try {
    personalUrl = new URL(pathCompletion('/personal'), new URL(base));
  } catch {
    return undefined;
  }

  return getPersonalDrawerTarget(href, personalUrl.href);
};

/**
 * 系统消息
 * @export
 * @param {any} props
 * @returns
 */

/** 关联流程信息（`getWorkflowDetail` 写入并渲染的三字段） */
interface SystemMessageProcessInfo {
  name: string;
  deleted: boolean;
  id: string;
}

interface SystemMessageProps extends InboxItem {
  inboxType: number;
}

interface SystemMessageState {
  showAddressBook: boolean;
  processInfo: SystemMessageProcessInfo | null;
}

/**
 * `ErrorDialog`（worksheet 目录的未类型化外部组件）在本文件被调用的**真实入参形状**：
 * 三个字段都是可选，且本文件只按这三种组合调用。集中声明一次，避免三个调用点重复写同一对象字面量类型。
 */
type ErrorDialogProps = {
  fileKey?: string | undefined;
  isBatch?: boolean | undefined;
  isAttachment?: boolean | undefined;
};

export default class SystemMessage extends PureComponent<SystemMessageProps, SystemMessageState> {
  declare msg: HTMLSpanElement | null | undefined;

  override state: SystemMessageState = {
    showAddressBook: false,
    processInfo: null,
  };

  override componentDidMount() {
    const that = this;

    if (this.msg) {
      $(this.msg).on('click', 'a', function (this: HTMLElement, evt) {
        const $this = $(this);
        const rawHref = $this.attr('href');
        if (!evt.altKey && !evt.ctrlKey && !evt.metaKey && !evt.shiftKey && !evt.button) {
          const target = getInboxPersonalDrawerTarget(rawHref);
          if (target) {
            evt.preventDefault();
            evt.stopPropagation();
            import('src/pages/chat/containers/SettingDrawer/PersonalDrawer')
              .then(({ default: openPersonalDrawer }) => openPersonalDrawer(target))
              .catch(() => {
                if (rawHref) navigateTo(rawHref);
              });
            return;
          }
        }
        const href = removeWebUrlPrefix($(evt.target).attr('href'));
        // 擦除标记：split 首段必存在（原 any 直接取）；缺省时原实现抛原生 TypeError。
        const hrefWithoutQuery = href.split('?')[0] as string;

        if ($(evt.target).attr('t') === 'taskCmd') {
          var opValue = $this.attr('opvalue');
          var taskId = $this.attr('taskid');
          var opUser = $this.attr('opuser');
          var func: 'agreeApplyJoinTask' | 'refuseJoinTask' = opValue === '1' ? 'agreeApplyJoinTask' : 'refuseJoinTask';
          TaskCenterController[func]({
            taskID: taskId,
            accountID: opUser,
          }).then(function (data: { status?: unknown; error?: { msg?: string } | null }) {
            if (data.status) {
              alert(_l('操作成功'));
            } else if (data.error) {
              alert(data.error.msg, 3);
            } else {
              alert(_l('操作失败'), 2);
            }
          });
          return;
        } // 群组 和 好友

        if (href.indexOf('addresslist') > -1) {
          evt.preventDefault();
          evt.stopPropagation();
          const { type, gid } = getRequest(href.slice(href.indexOf('?')));

          if (type === 'group' && typeof gid === 'string' && gid) {
            import('src/pages/Group/settingGroup').then(func => {
              func.default({
                groupID: gid,
                isApprove: true,
              });
            });
          } else {
            that.setState({
              showAddressBook: true,
            });
          }

          return;
        } // 工作流

        if (href.indexOf('workflowinstance') > -1) {
          evt.preventDefault();
          evt.stopPropagation();
          const ids = hrefWithoutQuery.slice(hrefWithoutQuery.indexOf('workflowinstance') + 17).split('/');
          const div = document.createElement('div');
          const root = createRootWithAntdConfig(div);
          root.render(
            <Suspense fallback={null}>
              <LoadableExecDialog
                id={ids[0]}
                workId={ids[1]}
                onLoad={() => {
                  const refreshBtn = document.querySelector('.ChatPanel-active .inboxHeader .refreshBtn');
                  refreshBtn && (refreshBtn as HTMLElement).click();
                }}
                onClose={() => {
                  root.unmount();
                }}
              />
            </Suspense>,
          );
          return;
        }

        if (href.indexOf('excelerrorpage') > -1) {
          evt.preventDefault();
          evt.stopPropagation();
          const id = hrefWithoutQuery.slice(hrefWithoutQuery.indexOf('excelerrorpage') + 15).split('/');
          // 擦除标记：`openErrorDialog` 的形参尚未类型化（其自身批次处理），这里按真实调用形状收窄。
          (ErrorDialog as unknown as (props: ErrorDialogProps) => void)({
            fileKey: id[0],
          });
          return;
        }

        if (href.indexOf('excelbatcherrorpage') > -1) {
          evt.preventDefault();
          evt.stopPropagation();
          const id = hrefWithoutQuery.slice(hrefWithoutQuery.indexOf('excelbatcherrorpage') + 15).split('/');
          (ErrorDialog as unknown as (props: ErrorDialogProps) => void)({
            fileKey: id[1],
            isBatch: true,
          });
          return;
        }

        // MAP平台
        if (href.indexOf('map/admin') > -1 || href.indexOf('map/packages') > -1) {
          evt.preventDefault();
          evt.stopPropagation();
          window.open(href);
          return;
        }

        // 工作表导入附件
        if (href.indexOf('importattachmentserrorpage') > -1) {
          evt.preventDefault();
          evt.stopPropagation();
          const arr = hrefWithoutQuery.split('/');
          (ErrorDialog as unknown as (props: ErrorDialogProps) => void)({
            fileKey: arr[arr.length - 1],
            isAttachment: true,
          });
          return;
        }

        const matchedAppPath = (location.pathname.match(/\/app\/([\w-]{36})/) || '')[0]; // 应用首页

        if (
          matchedAppPath &&
          /\/app\/[\w-]{36}$/.test(href) &&
          matchedAppPath === (href.match(/\/app\/([\w-]{36})/) || '')[0]
        ) {
          evt.preventDefault();
          evt.stopPropagation();
          navigateTo(new URL(href.startsWith('http') ? href : location.origin + href).pathname + '?from=system');
        } // 浏览应用埋点

        if (/\/app\/([\w-]{36})$/.test(href)) {
          evt.preventDefault();
          const appId = (href.match(/[\w-]{36}/) || '')[0];
          addBehaviorLog('app', appId);
          return;
        } // map应用审核 || 人事

        if (href.indexOf('admin/applications/') > -1 || href.indexOf('hr/check/') > -1) {
          evt.preventDefault();
          evt.stopPropagation();
          window.open(href);
          return;
        } // 反馈给 HAP

        if (href.indexOf('agent/feedback/') > -1) {
          // decode: false 保持 path-to-regexp 6 的语义：v8 默认解码参数，遇到畸形
          // 百分号会抛 URIError。这里匹配的 href 来自【消息内容】，是用户可控的。
          const agentParams = match('/agent/feedback/:processId/:nodeId/:instanceId', { decode: false });
          const agentMatch = agentParams(href);

          if (!agentMatch) return;

          const { processId, nodeId, instanceId } = agentMatch.params;

          evt.preventDefault();
          evt.stopPropagation();
          logDialog({
            processId,
            nodeId,
            instanceId,
          });
        }
      });
    }
  }

  getWorkflowDetail = () => {
    const { processId = null } = this.props;
    if (!processId || this.state.processInfo) return;
    processAjax
      .getProcessById({
        id: processId,
      })
      .then(res => {
        this.setState({
          processInfo: {
            name: res.name,
            deleted: res.deleted,
            id: res.id,
          },
        });
      })
      .catch(() => {
        this.setState({
          processInfo: {
            name: '',
            deleted: true,
            id: '',
          },
        });
      });
  };

  override render() {
    const { Message = {}, createTime, inboxType, app = null, processId = null, status, readTime } = this.props;
    const { showAddressBook, processInfo } = this.state;
    // 边界断言：父级把收件箱条目字段直接透传为 props（`formatInboxItem` 的入参见其切片）。
    const { typeName, isFavorite, inboxId } = formatInboxItem(this.props);
    const parse = Emotion.parse;
    // 星标在 wire 上是字符串 '0'/'1'（`Star` 按 === '1' 判断）。`InboxItem.isFavorite` 已按真实消费
    // 形状声明为 `string | number | boolean`（服务端与本地两种形态），而 `Star` 的 props 只接受字符串——
    // 这里把透传值收窄到 `Star` 的真实入参类型，不改对象字面量形态。
    const starProps = {
      isFavorite,
      inboxId,
    };
    delete whiteList.video;
    let content = Message.content || '';
    const xssOptions = {
      whiteList: Object.assign({}, whiteList, {
        a: ['target', 'href', 'title', 'optype', 'opvalue', 'taskid', 'opuser', 't'],
      }),
    };

    if (md.global.Account.isPortal) {
      content = content
        .replace(/<a data-accountid=[^>]*/gi, '<a') //不能点击用户
        .replace(/<a href="\/app\/[^>]*/gi, '<a'); //不能点击应用
    } // 直接进到外部门户审批列表

    if (content.indexOf('/admin/expansionservice') === -1) {
      content = content.replace(/\/portaluser.*?>/g, `/role/external/pending" >`);
    }

    const hasApp =
      [
        MSGTYPES.WorkSheetMessage,
        MSGTYPES.WorkFlowMessage,
        MSGTYPES.WorkFlowTaskMessage,
        MSGTYPES.WorkFlowUserTaskMessage,
        MSGTYPES.WorkFlowSendTaskMessage,
        MSGTYPES.WorkFlowSendMessage,
      ].includes(inboxType) && app;
    const done =
      [MSGTYPES.WorkFlowTaskMessage, MSGTYPES.WorkFlowUserTaskMessage, MSGTYPES.WorkFlowSendTaskMessage].includes(
        inboxType,
      ) && !!status;
    const richWorkflowNotice = [
      MSGTYPES.WorkFlowMessage,
      MSGTYPES.WorkFlowTaskMessage,
      MSGTYPES.WorkFlowUserTaskMessage,
      MSGTYPES.WorkFlowSendTaskMessage,
      MSGTYPES.WorkFlowSendMessage,
    ].includes(inboxType) && isWorkflowNoticeRichText(content);
    const ContentTag = richWorkflowNotice ? 'div' : 'span';
    const value = richWorkflowNotice
      ? sanitizeWorkflowNoticeHtml(content)
      : xss(content.replace(/[\r\n]/g, '<br />'), xssOptions);
    const linkifyValue = parse(linkifySanitizedHtml(value, xssOptions));

    const renderIcon = () => {
      if (hasApp && app.status === 1) {
        return (
          <span
            className="msgIcon flexRow alignItemsCenter justifyContentCenter"
            style={{
              background: app.color,
            }}
          >
            <SvgIcon url={app.iconUrl} fill="var(--color-white)" size={20} />
          </span>
        );
      }

      if (content.includes('integrationApi') && !app) {
        return (
          <span
            className="msgIcon flexRow alignItemsCenter justifyContentCenter Font20"
            style={{
              background: 'var(--color-primary)',
              color: 'var(--color-white)',
            }}
          >
            <i className="icon-connect" />
          </span>
        );
      }

      if (
        [
          MSGTYPES.WorkFlowMessage,
          MSGTYPES.WorkFlowTaskMessage,
          MSGTYPES.WorkFlowUserTaskMessage,
          MSGTYPES.WorkFlowSendTaskMessage,
          MSGTYPES.WorkFlowSendMessage,
        ].includes(inboxType) &&
        !this.props.accountId &&
        !app
      ) {
        return (
          <span className="msgIcon flexRow alignItemsCenter justifyContentCenter Font20">
            <i className="chat_workflow" />
          </span>
        );
      }

      return <Avatar {...this.props} />;
    };

    return (
      <div className="messageItem">
        <div className="Left">{renderIcon()}</div>
        <div className="itemMain">
          <Star {...starProps} />
          <div className="pRight25">
            <div className="textMsg">
              <span
                dangerouslySetInnerHTML={{
                  __html: typeName,
                }}
              />
              {typeName && <span className="mRight5 textTertiary">:</span>}
              <ContentTag
                className={richWorkflowNotice ? 'workflowNoticeRichText' : undefined}
                dangerouslySetInnerHTML={{
                  __html: linkifyValue,
                }}
                ref={el => {
                  this.msg = el;
                }}
              />
            </div>
            <div className="textTertiary mTop8">
              {done && (
                <Tooltip title={`${formatMsgDate(dateConvertToUserZone(readTime))} ${_l('完成')}`}>
                  <Done className="hoverColorPrimary Hand">
                    <Icon icon="done" className="mRight6" />
                    <span className="text">{(MSG_DONE_TEXT as Record<number, string>)[inboxType] || _l('已处理')}</span>
                    <span className="mRight12 mLeft12 textDisabled">|</span>
                  </Done>
                </Tooltip>
              )}
              {formatMsgDate(dateConvertToUserZone(createTime))}
              {hasApp && (
                <Fragment>
                  <Dot></Dot>
                  {app.status === 2 ? (
                    <span>{app.name || _l('应用已删除')}</span>
                  ) : (
                    <span className="bottomAppNameWrap">
                      <a
                        className="textTertiary hoverColorPrimary inboxAppName"
                        target="_blank"
                        href={pathCompletion(`/app/${app.id}`)}
                        onMouseEnter={this.getWorkflowDetail}
                      >
                        {app.name}
                      </a>
                      {processId && processInfo && (
                        <Fragment>
                          <span className="mLeft15 fromProcessId">
                            {_l('来自流程')}：
                            {processInfo.deleted ? (
                              _l('已删除')
                            ) : (
                              <a
                                target="_blank"
                                className="textTertiary hoverColorPrimary"
                                href={pathCompletion(`/workflowedit/${processInfo.id}`)}
                              >
                                {processInfo.name}
                              </a>
                            )}
                          </span>
                        </Fragment>
                      )}
                    </span>
                  )}
                </Fragment>
              )}
            </div>
          </div>
        </div>

        {showAddressBook && (
          <Suspense fallback={null}>
            <LoadableAddressBook
              showNewFriends={true}
              showAddressBook={true}
              closeDialog={() =>
                this.setState({
                  showAddressBook: false,
                })
              }
            />
          </Suspense>
        )}
      </div>
    );
  }
}
