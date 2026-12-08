import _ from 'lodash';
import Icon from 'ming-ui/components/Icon';
import { ACTION_ID, APP_TYPE } from '../../enum';
import { NODE_ICON } from '../config';

export default ({ type, appType, actionId, isPlugin, moduleType, isFirst, isLast }: { type: any; appType: any; actionId: any; isPlugin: any; moduleType: any; isFirst: any; isLast: any }) => {
  let { icon, bgColor }: { icon?: string | Partial<Record<number, string>>; bgColor?: string | Partial<Record<number, string>> } = NODE_ICON[type as keyof typeof NODE_ICON] || {};

  if (typeof icon === 'object') {
    icon = icon[actionId] || icon[appType];
  }

  if (typeof bgColor === 'object') {
    bgColor = bgColor[actionId] || bgColor[appType];
  }

  // 外部门户
  if (appType === APP_TYPE.EXTERNAL_USER) {
    icon = actionId === ACTION_ID.ADD ? 'invited_users' : 'update_information';
  }

  // 任务
  if (appType === APP_TYPE.TASK) {
    icon = 'assignment';
    bgColor = 'var(--color-task)';
  }

  // 日程
  if (appType === APP_TYPE.CALENDAR) {
    icon = 'sidebar_calendar';
    bgColor = 'var(--color-calendar)';
  }

  // webhook 事件推送
  if (appType === APP_TYPE.EVENT_PUSH) {
    icon = 'sending';
  }

  // 电子开票
  if (appType === APP_TYPE.INVOICE) {
    icon = 'Invoice';
    bgColor = 'var(--color-hr)';
  }

  // 支付订单退款
  if (appType === APP_TYPE.REFUND) {
    icon = 'refund';
    bgColor = 'var(--color-hr)';
  }

  if (type === 'action' && actionId === ACTION_ID.UPDATE_RECORD_FOLLOWERS) {
    icon = 'people_alt_6';
    bgColor = 'var(--color-info)';
  }

  // 校准数据
  if (_.includes([ACTION_ID.REFRESH_SINGLE_DATA, ACTION_ID.REFRESH_MULTIPLE_DATA], actionId)) {
    icon = 'architecture';
    bgColor = 'var(--color-task)';
  }

  // 支付链接
  if (actionId === ACTION_ID.RECORD_LINK_PAY) {
    icon = 'Collection';
  }

  // 插件输入参数异化
  if (isPlugin && isFirst) {
    bgColor = 'var(--color-info)';
  }

  // 插件输出参数异化
  if (isPlugin && isLast) {
    icon = 'output';
    bgColor = 'var(--color-info)';
  }

  // ai actions
  if (moduleType === 1) {
    icon = 'auto_awesome';
    bgColor = 'var(--color-primary)';
  }

  return (
    <div className="workflowNodeIconWrap" style={{ backgroundColor: bgColor as string, width: 22, height: 22 }}>
      <Icon icon={icon as string} style={{ color: 'var(--color-white)' }} />
    </div>
  );
};
