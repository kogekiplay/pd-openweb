import { useEffect } from 'react';
import { InputNumber } from 'antd';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon, Checkbox, Dropdown } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import { SettingItem } from '../../styled';
import { getAdvanceSetting, handleAdvancedSettingChange } from '../../util/setting';

const PointerConfigWrap = styled(SettingItem)`
  .settingContent {
    display: flex;
  }
`;

const ROUND_TYPE = [
  {
    text: _l('向上舍入'),
    value: '1',
  },
  {
    text: _l('向下舍入'),
    value: '0',
  },
  {
    text: _l('四舍五入'),
    value: '2',
  },
];

export default function PointConfig({ data = {}, onChange }: {
  data?: import('src/utils/controlTypes').FormControl | undefined;
  onChange(value: Partial<import('src/utils/controlTypes').FormControl> & { dotformat?: string | undefined }): void;
}) {
  const { dot = 2 } = data;
  const {
    numshow,
    dotformat = '0',
    roundtype = _.includes([6, 8, 31, 37], data.type) ? '2' : '0',
  } = getAdvanceSetting(data);
  const maxDot = _.includes([6, 31, 37], data.type) && numshow === '1' ? 12 : 14;

  // 百分比配置小数点最大12
  useEffect(() => {
    if (dot > maxDot) {
      onChange({ dot: 12 });
    }
  }, [data.controlId, numshow]);

  const inputValue =
    dot === ('' as unknown as number) || dot === undefined || !Number.isFinite(Number(dot))
      ? null
      : Number(dot);

  const handleChange = (val: string | number | null) => {
    if (val === null || val === '') {
      onChange({ dot: '' as unknown as number });
      return;
    }
    const parsed = typeof val === 'number' ? val : Number(val);
    if (!Number.isFinite(parsed)) {
      onChange({ dot: 0 });
      return;
    }
    onChange({ dot: Math.max(0, Math.min(maxDot, Math.trunc(parsed))) });
  };

  return (
    <PointerConfigWrap>
      <div className="settingItemTitle">{_l('小数位数')}</div>
      <div className="flexCenter">
        <div className="settingContent">
          <InputNumber
            style={{ width: 88 }}
            min={0}
            max={maxDot}
            precision={0}
            step={1}
            controls
            changeOnWheel={false}
            value={inputValue}
            onChange={handleChange}
          />
        </div>
        {_.includes([6, 8], data.type) ? null : (
          <Dropdown
            className="mLeft12"
            border
            value={roundtype}
            data={ROUND_TYPE}
            onChange={value => onChange(handleAdvancedSettingChange(data, { roundtype: value }))}
          />
        )}
      </div>
      {dot ? (
        <Checkbox
          size="small"
          className="mTop8"
          checked={dotformat === '1'}
          onClick={(checked: boolean) => onChange(handleAdvancedSettingChange(data, { dotformat: checked ? '0' : '1' }))}
        >
          <span style={{ marginRight: '4px' }}>{_l('省略末尾的 0')}</span>
          <Tooltip
            title={_l('勾选后，不足小数位数时省略末尾的0。如设置4位小数时，默认显示完整精度2.800，勾选后显示为2.8')}
          >
            <Icon icon="help" className="textDisabled Font15" />
          </Tooltip>
        </Checkbox>
      ) : null}
    </PointerConfigWrap>
  );
}
