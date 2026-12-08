import { useState } from 'react';
import Trigger from '@rc-component/trigger';
import _ from 'lodash';
import { bool, func, node, oneOf, oneOfType, string } from 'prop-types';
import styled from 'styled-components';
import { Icon } from 'ming-ui';

const Con = styled.div`
  position: absolute;
  z-index: 1002;
  ${({ pos }) => `${pos === 'top' ? 'top' : 'bottom'}: -26px;`}
  left: 0;
  white-space: nowrap;
  padding: 0 var(--space-2);
  height: 26px;
  line-height: 26px;
  font-size: var(--font-xs);
  color: var(--color-white);
  background-color: ${({ color }) => color || 'var(--color-error-text)'};
  .delIcon {
    cursor: pointer;
    color: var(--color-on-app-paper-70);
    margin-left: var(--space-2);
    &:hover {
      color: var(--color-white);
    }
  }
`;

const Angle = styled.div`
  position: absolute;
  ${({ pos }) => `${pos === 'top' ? 'bottom' : 'top'}: -6px;`}
  left: 0;
  border: 3px solid transparent;
  border-left-color: ${({ color }) => color || 'var(--color-error-text)'};
  ${({ pos, color }) =>
    pos === 'top'
      ? `border-top-color: ${color || 'var(--color-error-text)'};`
      : `border-bottom-color: ${color || 'var(--color-error-text)'};`}
`;

interface CellErrorTipProps {
  pos?: 'top' | 'bottom' | undefined;
  error?: string | undefined;
  updateErrorState?: (() => void) | undefined;
  color?: string | undefined;
}
type PopupContainer = HTMLElement | null | (() => HTMLElement | null) | undefined;
interface CellErrorTipTriggerProps extends CellErrorTipProps {
  visible?: boolean | undefined;
  popupContainer?: PopupContainer;
  children: import('react').ReactElement;
}

function CellErrorTipContent(props: CellErrorTipProps) {
  const { pos = 'top', error, color } = props;
  const [closed, setClosed] = useState(false);

  if (closed) return null;

  return (
    <Con pos={pos} color={color}>
      <Angle color={color} pos={pos} />
      {error}
      <Icon icon="close" className="mLeft8 delIcon" onClick={() => setClosed(true)} />
    </Con>
  );
}

export default function CellErrorTip(props: CellErrorTipProps) {
  const { error } = props;

  if (!error) return null;

  // 用 error 做 key，错误变化时重新挂载，手动关掉的提示不会影响下一个错误的展示
  return <CellErrorTipContent key={error} {...props} />;
}

CellErrorTip.propTypes = {
  pos: oneOf(['top', 'bottom']),
  error: string,
  updateErrorState: func,
};

// 表格 main 区域由 react-window 渲染，带 will-change: transform 会形成层叠上下文，且 overflow: hidden，
// 挂在其中的错误提示既会被裁剪，也盖不过之后渲染的底部统计行（bottom-*）。
// 表格根容器（.sheetViewTable）没有裁剪也不在该层叠上下文内，提示挂到这里可以同时绕开两者。
function getErrorTipContainer(popupContainer: PopupContainer) {
  const con = _.isFunction(popupContainer) ? popupContainer() : popupContainer;

  return (con && _.isFunction(con.closest) && con.closest<HTMLElement>('.sheetViewTable')) || con || document.body;
}

/**
 * 把错误提示以浮层方式渲染在表格根容器上，用于提示朝下展示、会被底部统计行遮挡的单元格（如子表第一行）
 */
export function CellErrorTipTrigger(props: CellErrorTipTriggerProps) {
  const { visible, error, color, popupContainer, children } = props;

  return (
    <Trigger
      popupVisible={!!visible && !!error}
      popup={<CellErrorTip error={error} color={color} pos="bottom" />}
      getPopupContainer={() => getErrorTipContainer(popupContainer)}
      autoDestroy
      zIndex={1051}
      popupAlign={{
        points: ['tl', 'bl'],
        offset: [0, 0],
        overflow: { adjustX: true },
      }}
    >
      {children}
    </Trigger>
  );
}

CellErrorTipTrigger.propTypes = {
  visible: bool,
  error: string,
  color: string,
  popupContainer: oneOfType([func, node]),
  children: node,
};
