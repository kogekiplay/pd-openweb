import type { CSSProperties, MouseEventHandler } from 'react';
import styled from 'styled-components';
import { Icon } from 'ming-ui';

interface RecordActionProps {
  className?: string;
  onClick?: MouseEventHandler<HTMLDivElement>;
}

const AddRecordWrap = styled.div`
  position: fixed;
  right: calc(20px + env(safe-area-inset-right, 0px));
  bottom: calc(20px + env(safe-area-inset-bottom, 0px));
  width: 60px;
  height: 60px;
  line-height: 50px;
  border-radius: 50%;
  color: var(--color-white);
  text-align: center;
  z-index: 10;
  box-shadow: var(--shadow-lg);
`;

const BatchOperationWrap = styled.div`
  width: 44px;
  height: 44px;
  text-align: center;
  border-radius: 50%;
  position: fixed;
  right: calc(20px + env(safe-area-inset-right, 0px));
  bottom: calc(20px + env(safe-area-inset-bottom, 0px));
  background-color: var(--color-background-card);
  box-shadow: var(--shadow-md);
  z-index: 2;
  color: var(--color-text-tertiary);
  &.bottom70 {
    bottom: calc(70px + env(safe-area-inset-bottom, 0px));
  }
`;

export function AddRecordBtn(props: RecordActionProps & { warpStyle?: CSSProperties; backgroundColor?: string; entityName?: string }) {
  const { className, warpStyle = {}, backgroundColor, onClick = () => {} } = props;
  return (
    <AddRecordWrap
      className={`addRecordItemWrapper ${className}`}
      style={{ ...warpStyle, backgroundColor }}
      onClick={onClick}
    >
      <Icon icon="add" className="Font36 LineHeight60" />
    </AddRecordWrap>
  );
}

export function BatchOperationBtn(props: RecordActionProps & { style?: CSSProperties }) {
  const { style, className, onClick = () => {} } = props;
  return (
    <BatchOperationWrap className={className} style={style} onClick={onClick}>
      <Icon icon={'done_all'} className="Font24 LineHeight44" />
    </BatchOperationWrap>
  );
}
