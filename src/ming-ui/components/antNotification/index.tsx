import { notification } from 'antd';
import cx from 'classnames';
import styled from 'styled-components';
import Icon from '../Icon';
import './index.less';

const DefaultBtn = styled.div`
  max-width: 120px;
  padding: 0 var(--space-3);
  line-height: 32px;
  text-overflow: ellipsis;
  white-space: nowrap;
  overflow: hidden;
  color: var(--color-primary);
  text-align: center;
  cursor: pointer;
  background: var(--color-background-secondary);
  &:hover {
    background: var(--color-background-hover);
  }
`;

const defaultClass = 'mdNotification';

const defaultProps = {
  placement: 'bottomLeft',
  duration: 5,
  bottom: 30,
};

function getIconName(type = 'success') {
  return (
    {
      success: 'check_circle',
      error: 'cancel',
      warning: 'error1',
      info: 'info',
    }[type] || ''
  );
}

const getProps = (props, type = 'success') => {
  const { className, btnText, onBtnClick, loading, message, title, btn, actions, description, color, ...rest } = props;

  const getIcon = () => {
    if (loading) {
      return (
        <div className="notificationIconWrap">
          <Icon icon="loading_button" />
        </div>
      );
    }

    return <Icon icon={getIconName(type)} className={type} style={{ color }} />;
  };

  const mergedTitle = title ?? message;
  const defaultAction = btnText ? <DefaultBtn onClick={onBtnClick}>{btnText}</DefaultBtn> : null;
  const mergedActions = actions !== undefined ? actions : btn !== undefined ? btn : defaultAction;

  // 如果使用默认样式，传入按钮文字, 否则传入自定义按钮
  return {
    ...defaultProps,
    actions: mergedActions,
    icon: getIcon(),
    style: { borderTopColor: color },
    ...rest,
    title: mergedTitle && (
      <div className="ellipsis" title={mergedTitle}>
        {mergedTitle}
      </div>
    ),
    description: description && (
      <div className="antNotificationDescription" title={typeof description === 'string' ? description : ''}>
        {description}
      </div>
    ),
    className: cx(defaultClass, type, className),
    closeIcon: <Icon icon="close" className="closeNotice" />,
    onClose: () => {
      // 多窗口关闭
      if (props.key && !window.platformENV.isOverseas && !window.platformENV.isLocal) {
        window.mdyAPI(
          '',
          '',
          {
            accountId: md.global.Account.accountId,
            noticeId: props.key,
            type: props.removeReadType ? undefined : 3,
          },
          {
            ajaxOptions: {
              type: 'GET',
              url: `${md.global.Config.MdNoticeServer}/notice/read`,
            },
          },
        );
      }
    },
  };
};

const antNotification = {
  ...notification,
  success(props) {
    return notification.success(getProps(props, 'success'));
  },
  error(props) {
    return notification.error(getProps(props, 'error'));
  },
  info(props) {
    return notification.info(getProps(props, 'info'));
  },
  // antd 5 彻底移除了 notification.warn（v4 时代就已废弃），统一走 warning。
  // 本仓对外仍同时暴露 warn/warning 两个入口，调用方不用改。
  warn(props) {
    return notification.warning(getProps(props, 'warning'));
  },
  warning(props) {
    return notification.warning(getProps(props, 'warning'));
  },
  // antd 5 起 notification 没有 close 了（改叫 destroy(key)），上面的 ...notification 展开不出来。
  // 全仓 11 处 antNotification.close(key) 在 antd 升级后都会当场抛 TypeError —— 点通知上的
  //「下载」等按钮，window.open 照常执行，通知却关不掉。补回这个入口，调用方不用改
  close(key: string) {
    notification.destroy(key);
  },
};

export default antNotification;
