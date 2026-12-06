import styled from 'styled-components';
import { FlexCenter } from 'worksheet/styled';
import { browserIsMobile } from 'src/utils/common';
import { Icon } from 'ming-ui';

const CountTip = styled(FlexCenter)`
  box-sizing: border-box;
  min-width: 24px;
  height: 24px;
  margin-right: var(--space-1);
  line-height: 24px;
  border-radius: var(--radius-pill);
  color: var(--color-white);
  font-weight: bold;
  cursor: pointer;
  padding: ${props => (props.visible ? '0 8px' : '0 4px 0 8px')};
  background: ${props => (props.visible ? 'var(--color-text-tertiary)' : 'var(--color-primary)')};
  box-shadow: ${props => (props.visible ? 'none' : 'var(--shadow-md)')};
`;
export default ({ count, rowId, visible, onClick }: { rowId?: string; [key: string]: any }) => (
  <CountTip
    className="countTip"
    visible={visible && count}
    onClick={(e: import('react').MouseEvent<HTMLElement>) => {
      e.stopPropagation();
      if (count) {
        onClick({ rowId, visible: !visible });
      }
    }}
  >
    <span>{count}</span>
    {count > 0 && !visible && !browserIsMobile() && <Icon icon="navigate_next" />}
  </CountTip>
);
