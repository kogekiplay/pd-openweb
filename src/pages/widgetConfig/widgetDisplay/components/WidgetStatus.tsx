import type { FormControl } from 'src/utils/controlTypes';
import type { CSSProperties } from 'react';
import styled from 'styled-components';
import { Icon } from 'ming-ui';

const StatusWrap = styled.div`
  max-height: 18px;
  i {
    font-size: var(--font-xl);
    margin-left: 3px;
    // &:first-child {
    //   margin-left: ${props => (props.showTitle ? '3px' : '0px')};
    // }
    &.title {
      color: var(--color-primary-text);
    }
  }
`;

export default function WidgetStatus({ data, showTitle, style }: { data: FormControl; showTitle?: boolean | undefined; style?: CSSProperties | undefined }) {
  let { fieldPermission } = data;
  fieldPermission = fieldPermission || '111';
  const [visible, , canAdd] = fieldPermission.split('');
  return (
    <StatusWrap showTitle={showTitle} style={style}>
      {data.attribute === 1 && <Icon icon="ic_title" className="title" />}
      {[visible, canAdd].some(i => i === '0') && (
        <Icon
          icon="visibility_off"
          style={{ color: visible === '0' ? 'var(--color-text-tertiary)' : 'var(--color-warning)' }}
        />
      )}
    </StatusWrap>
  );
}
