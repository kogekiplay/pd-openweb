import type { ReactNode } from 'react';
import styled from 'styled-components';
import { Icon } from 'ming-ui';

const Con = styled.div`
  width: 100%;
  height: 100%;
  padding: 10px 0;
  overflow: hidden;
  position: absolute;
  top: 0;
  left: 0;
  background: var(--color-background-primary);
  z-index: 1;
  // transform: ${props => `translateX(${-props.width}px)`};
  .backBtn {
    width: 36px;
    height: 36px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    margin-left: -8px;
  }
  .rightSidebar-content {
    overflow-y: auto;
    z-index: 1;
    background: var(--color-background-primary);
    padding-bottom: 30px;
  }
`;

interface RightSidebarProps {
  name?: string | undefined;
  onHideSidebar: () => void;
  children?: ReactNode;
}

export default function RightSidebar(props: RightSidebarProps) {
  const { onHideSidebar, children } = props;
  const width = document.documentElement.clientWidth - 60;
  return (
    <Con className="flexColumn" width={width}>
      <div className="pLeft15 pRight15 flexRow valignWrapper mBottom10">
        <Icon className="textTertiary Font22 backBtn" icon="backspace" onClick={onHideSidebar} />
        <div className="flex textTertiary Font13 mLeft12 ellipsis">{props.name}</div>
        <Icon className="textTertiary close" icon="close" onClick={onHideSidebar} />
      </div>
      <div className="rightSidebar-content flex">{children}</div>
    </Con>
  );
}
