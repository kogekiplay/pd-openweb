import { Fragment, useEffect } from 'react';
import { handleAdvancedSettingChange } from '../../util/setting';
import Formula from '../components/formula/Formula';
import SwitchType from '../components/formula/SwitchType';
import type { FormControl } from 'src/utils/controlTypes';

interface FormulaNumberProps {
  data: FormControl;
  onChange: (data: FormControl) => void;
  className?: string | undefined;
  fromAggregation?: boolean | undefined;
  allControls?: FormControl[] | undefined;
  dataSourceTitle?: string | undefined;
}

export default function FormulaNumber(props: FormulaNumberProps) {
  const { data, onChange } = props;
  useEffect(() => {
    // 初始化用老数据unit覆盖suffix
    if (data.unit) {
      onChange(handleAdvancedSettingChange({ ...data, unit: '' }, { suffix: data.unit }));
    }
  }, [data.controlId]);
  return (
    <Fragment>
      <SwitchType {...props} />
      <Formula
        {...props}
        onSave={(result: { formula: string; calType: number }) => {
          props.onChange({
            dataSource: result.formula,
            enumDefault: result.calType,
          });
        }}
      />
    </Fragment>
  );
}
