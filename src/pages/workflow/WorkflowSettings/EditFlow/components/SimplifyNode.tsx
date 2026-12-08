import { useRef, useState } from 'react';
import Trigger from '@rc-component/trigger';
import cx from 'classnames';
import styled from 'styled-components';
import { Dialog, Icon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import 'rc-trigger/assets/index.css';

const Box = styled.div`
  min-width: 160px;
  max-width: 261px;
  height: 40px;
  background: var(--color-background-primary);
  box-shadow: var(--shadow-sm);
  border-radius: var(--radius-pill);
  padding: 0 var(--space-3) 0 5px;
  position: relative;
  border: 1px solid var(--color-border-primary);
  transform: translateY(-20px);
  &.workflowItemDisabled {
    opacity: 0.5 !important;
  }
  &.errorShadow {
    box-shadow:
      0 0 1px 1px var(--color-error),
      var(--shadow-sm);
  }
  .approvalIcon {
    width: 30px;
    height: 30px;
    display: flex;
    align-items: center;
    justify-content: center;
    margin-right: 10px;
    border-radius: 50%;
    color: var(--color-white);
    font-size: var(--font-2xl);
  }
  .workflowOperate {
    color: var(--color-text-secondary);
    &:hover {
      color: var(--color-primary-text);
    }
  }
  .workflowNodeName {
    height: 28px;
    padding: var(--space-1);
    font-size: 15px;
    text-align: left;
    background: var(--color-border-secondary);
    color: var(--color-text-title);
    border: none;
  }
`;

type Props = {
  processId?: string | undefined;
  item?: { id: string; name?: string | undefined } | undefined;
  disabled?: boolean | undefined;
  isCopy?: boolean | undefined;
  updateNodeName?: (processId: string, nodeId: string, name: string) => void;
  deleteNode?: (processId: string, nodeId: string) => void;
  nodeClassName?: string | undefined;
  IconClassName?: string | undefined;
  IconElement?: import('react').ReactNode;
  allowMoreOperator?: boolean | undefined;
  info?: import('react').ReactNode;
  nodeTriggerFunc?: import('react').MouseEventHandler;
  IconTriggerFunc?: () => void;
  operatorTriggerFunc?: () => void;
};

export default (props: Props) => {
  const {
    processId,
    disabled,
    isCopy,
    item,
    updateNodeName,
    deleteNode,
    nodeClassName,
    IconClassName,
    IconElement,
    allowMoreOperator = true,
    info,
    nodeTriggerFunc = () => {},
    IconTriggerFunc = () => {},
    operatorTriggerFunc = () => {},
  } = props;
  const nodeNameRef = useRef<HTMLInputElement>(null);
  const [showOperate, setShowOperate] = useState(false);
  const [editName, setEditName] = useState(false);
  const list = [
    {
      text: _l('修改名称'),
      icon: 'edit',
      events: () => nodeNameEdit(),
    },
    {
      text: _l('删除'),
      icon: 'trash',
      events: () => {
        Dialog.confirm({
          className: 'deleteApprovalProcessDialog',
          title: <span style={{ color: 'var(--color-error-text)' }}>{_l('删除“%0”', item!.name)}</span>,
          onOk: () => {
            deleteNode!(processId!, item!.id);
          },
        });
      },
      className: 'flowNodeDel',
    },
  ];

  // 节点名称编辑
  const nodeNameEdit = () => {
    setEditName(true);
    setTimeout(() => {
      nodeNameRef && nodeNameRef.current!.focus();
    }, 100);
  };

  // 修改节点名称
  const updateName = (evt: { currentTarget: HTMLInputElement }) => {
    const name = evt.currentTarget.value.trim();

    if (name && name !== item!.name) {
      updateNodeName!(processId!, item!.id, name);
    }

    setEditName(false);
  };

  return (
    <Box
      className={cx('flexRow alignItemsCenter', { workflowItemDisabled: disabled || isCopy }, nodeClassName)}
      onMouseDown={nodeTriggerFunc}
    >
      <span
        className={cx('approvalIcon', IconClassName)}
        onMouseDown={e => {
          e.stopPropagation();
          IconTriggerFunc();
        }}
      >
        {IconElement}
      </span>
      <div className="flex Font14 bold ellipsis TxtCenter">
        {editName ? (
          <input
            name="simplifyNode"
            autoComplete="off"
            type="text"
            ref={nodeNameRef}
            className="workflowNodeName"
            defaultValue={item!.name}
            onMouseDown={evt => evt.stopPropagation()}
            onKeyDown={evt => evt.keyCode === 13 && updateName(evt)}
            onBlur={updateName}
          />
        ) : (
          <span onClick={nodeNameEdit}>{item!.name}</span>
        )}
      </div>
      {info && (
        <Tooltip title={info}>
          <Icon type="info_outline" className="Font14 textSecondary mLeft5" />
        </Tooltip>
      )}
      {allowMoreOperator && (
        <span className="workflowOperate mLeft10">
          <Trigger
            popupVisible={showOperate}
            action={['click']}
            popup={
              showOperate ? (
                <div className="flowNodeOperateList" style={{ minWidth: 180 }}>
                  <ul>
                    {list.map((item, index) => (
                      <li
                        key={index}
                        className={cx(item.className)}
                        onMouseDown={e => {
                          e.stopPropagation();
                          item.events();
                          setShowOperate(false);
                          index === 1 && operatorTriggerFunc();
                        }}
                      >
                        <Icon icon={item.icon} />
                        {item.text}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <div />
              )
            }
            popupAlign={{ points: ['tr', 'br'] }}
            onPopupVisibleChange={showOperate => setShowOperate(showOperate)}
          >
            <Icon icon="more_horiz" className="Font18 pointer" onMouseDown={e => e.stopPropagation()} />
          </Trigger>
        </span>
      )}
    </Box>
  );
};
