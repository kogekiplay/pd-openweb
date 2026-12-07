import styled from 'styled-components';
import { Icon } from 'ming-ui';

const EmptyWrap = styled.div`
  width: 100%;
  height: 100%;
  align-items: center;
  justify-content: center;
  background-color: var(--color-background-primary);
  color: var(--color-text-disabled);
  .Font50 {
    font-size: 50px;
    margin-bottom: 27px;
  }
`;

export default function SearchResultEmpty() {
  return (
    <EmptyWrap className="flexColumn">
      <Icon icon="h5_search" className="Font50" />
      <div className="textTertiary Font17 Bold">{_l('没有搜索结果')}</div>
    </EmptyWrap>
  );
}
