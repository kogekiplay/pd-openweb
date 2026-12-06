import type { FormControl } from 'src/utils/controlTypes';
import { get, head } from 'lodash';
import styled from 'styled-components';
import { Icon, Slider } from 'ming-ui';
import { CommonDisplay } from '../../styled';
import { getAdvanceSetting, levelSafeParse } from '../../util';

const NumberControlWrap = styled.div`
  display: flex;
  align-items: center;
  .numberContent {
    flex: 1;
    ${props => (props.isStep ? 'border-radius: var(--radius-sm) 0 0 var(--radius-sm);' : '')}
  }
  .numberControl {
    display: flex;
    flex-direction: column;
    .iconWrap {
      padding: 0 6px;
      border: 1px solid var(--color-border-primary);
      border-left: none;
      height: 17px;
      &:first-child {
        border-bottom: none;
      }
      i {
        color: var(--color-text-tertiary);
      }
    }
  }
`;

export default function FormulaNumber({ data }: { data: FormControl }) {
  const { hint } = data;
  const { showtype, min, max, numinterval, showinput } = getAdvanceSetting(data);
  const defaultValue = getAdvanceSetting(data, 'defsource') || [];
  const defValue = get(head(defaultValue), 'staticValue');
  const isStep = showtype === '3';

  if (showtype === '2') {
    const itemnames = getAdvanceSetting(data, 'itemnames');
    const itemcolor = getAdvanceSetting(data, 'itemcolor');
    return (
      <Slider
        disabled={true}
        showTip={false}
        itemnames={itemnames}
        itemcolor={itemcolor}
        showInput={showinput === '1'}
        min={parseFloat(String(min))}
        max={parseFloat(String(max))}
        step={parseFloat(String(numinterval))}
        value={levelSafeParse(defValue)}
      />
    );
  }

  return (
    <NumberControlWrap isStep={isStep}>
      <CommonDisplay className="numberContent">
        <div className="hint overflow_ellipsis">{defValue || hint}</div>
      </CommonDisplay>
      {isStep && (
        <div className="numberControl">
          <div className="iconWrap ">
            <Icon icon="arrow-up-border" className="pointer" />
          </div>
          <div className="iconWrap">
            <Icon icon="arrow-down-border" className="pointer" />
          </div>
        </div>
      )}
    </NumberControlWrap>
  );
}
