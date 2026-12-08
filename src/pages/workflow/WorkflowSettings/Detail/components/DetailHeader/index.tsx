import { Fragment } from 'react';
import cx from 'classnames';
import _ from 'lodash';
import { Icon, Support, SvgIcon } from 'ming-ui';
import { APP_TYPE, NODE_TYPE, PUSH_TYPE, SUPPORT_HREF } from '../../../enum';
import NodeNameInput from '../NodeNameInput';

// 获取当前打开节点的详细类型
const getNodeTypeForSupportHref = ({ actionId, appType, pushType }: WorkflowNodeHeaderData, selectNodeType?: number) => {
  if (selectNodeType === NODE_TYPE.FIRST) {
    return `${String(selectNodeType)}-${String(appType)}`;
  }

  if (_.includes([NODE_TYPE.ACTION, NODE_TYPE.SEARCH], selectNodeType)) {
    if (actionId === '1' || appType === 102) {
      return `${String(selectNodeType)}-${actionId}-${String(appType)}`;
    }

    return `${String(selectNodeType)}-${actionId}`;
  }

  if (selectNodeType === NODE_TYPE.AIGC) {
    return `${String(selectNodeType)}-${String(actionId)}`;
  }

  if (pushType === PUSH_TYPE.AUDIO) {
    return `${String(selectNodeType)}-${String(pushType)}`;
  }

  return String(selectNodeType);
};

export default function DetailHeader({
  data,
  icon,
  bg,
  updateSource,
  closeDetail,
  selectNodeType,
  removeNodeName,
  customNodeName,
  isPlugin,
}: DetailHeaderProps) {
  const { name, appType, app = {} } = data;
  const type = getNodeTypeForSupportHref(data, selectNodeType);
  const href = SUPPORT_HREF[type];
  let disabled = false;

  if (customNodeName) {
    return (
      <div className="workflowDetailHeader flexRow">
        <Icon icon="backspace" className="Font26 mRight10 textPrimary hoverColorPrimary pointer" onClick={closeDetail} />
        <div className="flex Font20 textPrimary bold">{customNodeName}</div>
      </div>
    );
  }

  // 插件 输入 输出异化
  if (isPlugin && _.includes([NODE_TYPE.FIRST, NODE_TYPE.PBC], selectNodeType)) {
    bg = 'BGBlue';
    customNodeName = selectNodeType === NODE_TYPE.FIRST ? _l('输入参数') : _l('输出参数');
    disabled = true;
  }

  return (
    <div
      className={cx('workflowDetailHeader flexRow', bg)}
      style={appType === APP_TYPE.PLUGIN ? { background: app.iconColor || 'var(--color-primary)' } : {}}
    >
      {removeNodeName ? (
        <div className="flex" />
      ) : (
        <Fragment>
          {appType === APP_TYPE.PLUGIN && app.iconName ? (
            <SvgIcon url={app.iconName} fill="var(--color-white)" size={24} />
          ) : (
            <i className={cx('Font24', icon)} />
          )}

          <NodeNameInput name={customNodeName || name} disabled={disabled} updateSource={updateSource} />
        </Fragment>
      )}
      {href && <Support href={href} type={1} className="workflowDetailHeaderSupport mLeft10" />}
      <Icon icon="delete" className="Font18 mLeft10" onClick={closeDetail} />
    </div>
  );
}

interface WorkflowNodeHeaderData {
  actionId?: number | string | undefined;
  appType?: number | undefined;
  pushType?: number | undefined;
  name?: string | undefined;
  app?: { iconColor?: string; iconName?: string } | undefined;
}

interface DetailHeaderProps {
  data: WorkflowNodeHeaderData;
  icon?: string | undefined;
  bg?: string | undefined;
  updateSource: React.ComponentProps<typeof NodeNameInput>['updateSource'];
  closeDetail?: (() => void) | undefined;
  selectNodeType?: number | undefined;
  removeNodeName?: boolean | undefined;
  customNodeName?: string | undefined;
  isPlugin?: boolean | undefined;
}
