import { useEffect, useState } from 'react';
import { Checkbox, Icon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import { getAdvanceSetting, handleAdvancedSettingChange } from 'src/pages/widgetConfig/util/setting';
import { NumberRange } from '../../../styled';
import InputValue from './InputValue';

interface SubListVerifyProps {
  data: import('src/utils/controlTypes').FormControl;
  onChange: (change: Partial<import('src/utils/controlTypes').FormControl>) => void;
}

export default function SubListVerify(props: SubListVerifyProps) {
  const { data, onChange } = props;
  const { enablelimit, min = '0', max = '200' } = getAdvanceSetting(data);
  const [tempMin, setMin] = useState<string | number>(min);
  const [tempMax, setMax] = useState<string | number>(max);

  useEffect(() => {
    setMin(min);
    setMax(max);
    if (min === '' && max === '' && enablelimit === '1') {
      onChange(handleAdvancedSettingChange(data, { enablelimit: '0' }));
    }
  }, [data.controlId, min, max]);

  return (
    <div className="widgetDisplaySettingWrap">
      <div className="labelWrap">
        <Checkbox
          size="small"
          checked={enablelimit === '1'}
          onClick={(checked: boolean) => {
            onChange(
              handleAdvancedSettingChange(
                data,
                checked ? { enablelimit: '0', min: '', max: '' } : { enablelimit: '1', min: '0', max: '200' },
              ),
            );
          }}
        >
          <span>
            {_l('限制添加行数')}
            <Tooltip placement="bottom" title={_l('未勾选时，最大支持输入1000行')}>
              <Icon icon="help" className="tipsIcon textTertiary Font16 pointer" />
            </Tooltip>
          </span>
        </Checkbox>
      </div>
      {enablelimit === '1' && (
        <NumberRange>
          <InputValue
            type={2}
            value={tempMin.toString()}
            placeholder={_l('最小')}
            onChange={(value: string | number) => setMin(value)}
            onBlur={(value: number | string) => {
              if ((value as number) > 1000) {
                value = 1000;
              } else if (max && (value as number) > Number(max)) {
                value = max;
              }

              setMin(value);
              onChange(handleAdvancedSettingChange(data, { min: value }));
            }}
          />
          <span>~</span>
          <InputValue
            type={2}
            value={tempMax.toString()}
            placeholder={_l('最大')}
            onChange={(value: string | number) => setMax(value)}
            onBlur={(value: number | string) => {
              if ((value as number) > 1000) {
                value = 1000;
              } else if (min && (value as number) <= Number(min)) {
                value = Number(min) + 1;
              } else if (value === 0) {
                value = 1;
              }

              setMax(value);
              onChange(handleAdvancedSettingChange(data, { max: value }));
            }}
          />
        </NumberRange>
      )}
    </div>
  );
}
