import type { FormControl } from 'src/utils/controlTypes';
import styled from 'styled-components';

const Search_Btn_Wrap = styled.div`
  display: flex;
  align-items: center;
  line-height: 36px;
  padding: 0 var(--space-6);
  border-radius: var(--radius-sm);
  border: 1px solid var(--color-border-primary);
  text-align: center;
  background-color: var(--color-background-primary);
  font-weight: 500;
  max-width: 320px;
  justify-content: center;
  span {
    width: 100%;
  }
`;

export default function Search_Btn({ data }: { data: FormControl }) {
  return (
    <Search_Btn_Wrap>
      <span className="overflow_ellipsis">{data.hint || _l('查询')}</span>
    </Search_Btn_Wrap>
  );
}
