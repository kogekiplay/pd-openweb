import type { FormControl } from 'src/utils/controlTypes';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import { getControlByControlId } from '../../../util';
import { getAdvanceSetting } from '../../../util/setting';

const FilterTextWrap = styled.div`
  display: flex;
  margin-top: 10px;
  background: var(--color-background-secondary);
  border: 1px solid var(--color-border-tertiary);
  border-radius: var(--radius-sm);
  padding: 5px 10px;
  position: relative;
  .editIcon {
    position: absolute;
    top: 8px;
    right: 12px;
  }
`;

export default function FilterText({ data, allControls }: { data: FormControl; allControls: FormControl[] }) {
  const filters = getAdvanceSetting(data, 'filters') || [];
  return (
    <FilterTextWrap>
      {filters.map((item, index: number) => {
        const { controlId } = item;
        const { controlName } = getControlByControlId(allControls, controlId || '');
        return (
          <div key={index} className="filterItem">
            {index > 0 && <div className="filterMode">{filters[index - 1]?.spliceType === 1 ? _l('且') : _l('或')}</div>}
            <div className="controlName">{controlName}</div>
            <div className="filterType"></div>
            <div className="filterInfo"></div>
          </div>
        );
      })}
      <div className="editIcon">
        <Icon icon="hr_edit" />
      </div>
    </FilterTextWrap>
  );
}
