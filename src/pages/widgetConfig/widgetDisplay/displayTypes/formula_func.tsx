import type { FormControl } from 'src/utils/controlTypes';
import { CommonDisplay } from '../../styled';
import { getAdvanceSetting } from '../../util';

export default function FormulaFunc({ data }: { data: FormControl }) {
  const { hint } = data;
  const { prefix, suffix } = getAdvanceSetting(data);
  return (
    <CommonDisplay>
      {prefix && <div className="prefix unit">{prefix}</div>}
      <div className="hint">{hint}</div>
      {suffix && <div className="unit">{suffix}</div>}
    </CommonDisplay>
  );
}
