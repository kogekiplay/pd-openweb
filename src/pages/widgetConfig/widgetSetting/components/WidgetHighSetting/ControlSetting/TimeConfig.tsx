import { Fragment } from 'react';
import { useSetState } from 'react-use';
import { Dropdown } from 'antd';
import cx from 'classnames';
import styled from 'styled-components';
import { Checkbox, Icon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import { DropdownContent, DropdownPlaceholder } from '../../../../styled';
import { getAdvanceSetting, handleAdvancedSettingChange } from '../../../../util/setting';
import TimeInput from '../../DynamicDefaultValue/inputTypes/TimeInput.jsx';
import type { FormControl } from 'src/utils/controlTypes';

const INTERVAL = [1, 5, 10, 15, 30, 60];

const IntervalWrap = styled(DropdownContent)`
  .item {
    line-height: 36px;
    padding: 0 var(--space-4);
  }
`;

function StartEndTime(props: { allControls: FormControl[]; [key: string]: any }) {
  const { data, onChange, allControls } = props;
  const min = getAdvanceSetting(data, 'min');
  const max = getAdvanceSetting(data, 'max');

  const handleValueChange = (value: NonNullable<React.ComponentProps<typeof TimeInput>['dynamicValue']>, mode: string) => {
    onChange(handleAdvancedSettingChange(data, { [mode]: JSON.stringify(value) }));
  };

  return (
    <Fragment>
      <div className={cx('labelWrap', { mBottom8: min })}>
        <Checkbox
          size="small"
          checked={!!min}
          onClick={(checked: boolean) => onChange(handleAdvancedSettingChange(data, { min: checked ? '' : JSON.stringify([]) }))}
        >
          <span>{_l('起始时间')}</span>
        </Checkbox>
      </div>
      {min && (
        <TimeInput
          {...(props as React.ComponentProps<typeof TimeInput>)}
          controls={allControls}
          hideSearchAndFun
          dynamicValue={min as React.ComponentProps<typeof TimeInput>['dynamicValue']}
          onDynamicValueChange={value => handleValueChange(value, 'min')}
        />
      )}
      <div className={cx('labelWrap', { mTop8: min, mBottom8: max })}>
        <Checkbox
          size="small"
          checked={!!max}
          onClick={(checked: boolean) => onChange(handleAdvancedSettingChange(data, { max: checked ? '' : JSON.stringify([]) }))}
        >
          <span>{_l('结束时间')}</span>
        </Checkbox>
      </div>
      {max && (
        <TimeInput
          {...(props as React.ComponentProps<typeof TimeInput>)}
          hideSearchAndFun
          controls={allControls}
          dynamicValue={max as React.ComponentProps<typeof TimeInput>['dynamicValue']}
          onDynamicValueChange={value => handleValueChange(value, 'max')}
        />
      )}
    </Fragment>
  );
}

export default function TimeConfig(props: Parameters<typeof StartEndTime>[0]) {
  const { data, onChange } = props;
  const { timeinterval } = getAdvanceSetting(data);

  const [{ timeIntervalVisible }, setVisible] = useSetState({ timeIntervalVisible: false });

  return (
    (<Fragment>
      <div className={'labelWrap'}>
        <Checkbox
          size="small"
          checked={!!timeinterval}
          onClick={(checked: boolean) => onChange(handleAdvancedSettingChange(data, { timeinterval: checked ? '' : '1' }))}
        >
          <span>{_l('预设分钟间隔')}</span>
          <Tooltip
            placement="bottom"
            title={_l('用于控制时间选择器上的分钟按多少间隔显示，但依然可手动输入任意分钟数')}
          >
            <Icon icon="help" className="tipsIcon textTertiary Font16 pointer" />
          </Tooltip>
        </Checkbox>
      </div>
      {timeinterval && (
        <Dropdown
          trigger={'click' as unknown as ['click']}
          className="mTop8 mBottom8"
          open={timeIntervalVisible}
          onOpenChange={v => setVisible({ timeIntervalVisible: v })}
          popupRender={() => <IntervalWrap>
              {INTERVAL.map(v => (
                <div
                  key={v}
                  className="item"
                  onClick={() => {
                    onChange(handleAdvancedSettingChange(data, { timeinterval: String(v) }));
                    setVisible({ timeIntervalVisible: false });
                  }}
                >
                  {_l('%0分钟', v)}
                </div>
              ))}
            </IntervalWrap>}
        >
          <DropdownPlaceholder className={cx({ active: timeIntervalVisible })} color="var(--color-text-primary)">
            {_l('%0分钟', timeinterval)}
            <Icon icon="arrow-down-border" className="Font16 textTertiary" />
          </DropdownPlaceholder>
        </Dropdown>
      )}
      <StartEndTime {...props} />
    </Fragment>)
  );
}
