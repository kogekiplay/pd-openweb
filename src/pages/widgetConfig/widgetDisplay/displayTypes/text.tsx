import type { FormControl } from 'src/utils/controlTypes';
import _ from 'lodash';
import { CommonDisplay } from '../../styled';
import { getAdvanceSetting } from '../../util';

export default function Text({ data }: { data: FormControl }) {
  const { hint, enumDefault } = data;
  const minHeight = getAdvanceSetting(data, 'minheight') || 90;

  return (
    <CommonDisplay style={_.includes([1, 3], enumDefault) ? { height: minHeight, alignItems: 'baseline' } : {}}>
      <div className="hint overflow_ellipsis">{hint}</div>
    </CommonDisplay>
  );
}
