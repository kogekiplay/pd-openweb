import type { HTMLAttributes, MouseEventHandler, ReactNode } from 'react';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import { FlexCenter, Text } from 'worksheet/styled';

interface AddRecordProps extends HTMLAttributes<HTMLDivElement> {
  onAddRecord: MouseEventHandler<HTMLDivElement>;
  width?: number;
  noItem?: boolean;
}

const BoardIconWrap = styled(FlexCenter)`
  flex-basis: auto;
  align-items: end;
  justify-content: space-between;
  box-sizing: border-box;
  min-width: ${props => props.size || '56px'};
  height: ${props => props.size || '56px'};
  padding: var(--space-2);
  background-color: var(--color-success);
  border-radius: var(--radius-sm);
`;
const VerticalItem = styled.div`
  background-color: var(--color-background-primary);
  width: 10px;
  height: ${props => props.height || '100%'};
`;
export interface BoardIconProps {
  size: string;
}

export const BoardIcon = ({ size }: BoardIconProps) => (
  <BoardIconWrap size={size}>
    <VerticalItem height="50%" />
    <VerticalItem />
    <VerticalItem height="75%" />
  </BoardIconWrap>
);

const ConfigHeaderWrap = styled(FlexCenter)`
  padding: 0 var(--space-6);
  border: 1px solid var(--color-border-secondary);
`;
export const ConfigHeader = ({ text }: { text: ReactNode }) => (
  <ConfigHeaderWrap>
    <BoardIcon size="18px" />
    <Text>{text}</Text>
    <Icon icon="close" />
  </ConfigHeaderWrap>
);

const AddWrap = styled(FlexCenter)`
  justify-content: center;
  background-color: var(--color-background-tertiary);
  border-radius: var(--radius-sm);
  cursor: pointer;
  width: ${props => `${props.width ? props.width : 280}px`};
  height: 36px;
  min-height: 36px;
  margin: ${props => (props.noItem ? '0 auto' : ' 0 auto 8px auto')};
  border-radius: var(--radius-sm);
  text-align: center;
  transition: all 0.25s;
  color: var(--color-text-tertiary);
  &:hover {
    background-color: var(--color-background-overlay-light);
    color: var(--color-primary-text);
  }
`;

const AddBoardWrap = styled(AddWrap)`
  text-align: left;
  margin: 0 auto var(--space-2) auto;
`;

export const AddRecord = ({ onAddRecord, ...rest }: AddRecordProps) => (
  <AddWrap onClick={onAddRecord} {...rest}>
    <Icon icon="add" style={{ fontSize: '22px' }} />
  </AddWrap>
);

export const AddBoard = ({ onAddBoard, text = _l('添加看板') }: { onAddBoard: MouseEventHandler<HTMLDivElement>; text?: ReactNode }) => (
  <AddBoardWrap onClick={onAddBoard}>
    <Icon icon="add" style={{ fontSize: '22px' }} />
    <Text>{text}</Text>
  </AddBoardWrap>
);
