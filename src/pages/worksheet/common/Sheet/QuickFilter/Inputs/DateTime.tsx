import type { FormControl } from 'src/utils/controlTypes';
import type { QuickFilterInputProps } from './Areas';
import React, { useState } from 'react';
import cx from 'classnames';
import _, { includes } from 'lodash';
import moment from 'moment';
import { func, shape, string } from 'prop-types';
import styled from 'styled-components';
import { Dropdown, MdAntDateRangePicker } from 'ming-ui';
import TimeZoneTag from 'ming-ui/components/TimeZoneTag';
import { DATE_TYPE } from 'worksheet/common/ViewConfig/components/fastFilter/config';
import DatePicker from 'src/components/Form/DesktopForm/widgets/Date';
import { getDatePickerConfigs, getShowFormat } from 'src/pages/widgetConfig/util/setting.js';
import { FILTER_CONDITION_TYPE } from 'src/pages/worksheet/common/WorkSheetFilter/enum';

function getPicker(type: string | number | undefined) {
  return {
    4: 'month',
    5: 'year',
  }[type as 4 | 5];
}

const Con = styled.div`
  position: relative;
  display: flex;
  align-items: center;
  height: 32px;
  line-height: 32px;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-sm);
  .backIcon {
    display: none;
    position: absolute;
    right: 0px;
    padding-right: 2px;
  }
  .customFormControlBox,
  .customAntPicker {
    box-shadow: none !important;
    outline: none !important;
    border: none !important;
    border-radius: var(--radius-sm);
    padding: var(--space-1) 11px var(--space-1) !important;
    font-size: var(--font-md) !important;
    background: var(--color-background-primary) !important;
    height: 30px !important;
    &.ant-picker-focused,
    &:focus,
    &:focus-within {
      box-shadow: none !important;
      outline: none !important;
    }
    .ant-picker-clear {
      display: none;
    }
    .ant-picker-input input {
      color: var(--color-text-primary) !important;
      font-size: var(--font-sm);
    }
  }
  &:hover:not(.active) {
    border-color: var(--border-color);
  }
  &.active {
    border-color: var(--color-primary);
  }
  &:not(.isEmpty):hover {
    .icon-event {
      display: none;
    }
    .clearIcon {
      display: inline-block;
    }
    .backIcon {
      cursor: pointer;
      display: inline-block;
      &:hover {
        color: var(--color-text-secondary);
      }
    }
  }
`;

const Content = styled.div`
  flex: 1;
  width: 0;
  .Dropdown {
    width: 100%;
    .Dropdown--input {
      padding: 0 10px !important;
      background: transparent !important;
    }
    .Icon.ming {
      position: absolute;
      right: 10px;
      line-height: 32px;
    }
  }
  &.isEmpty {
    .Dropdown--input .value,
    .mui-datetime-picker {
      color: var(--color-text-disabled);
    }
  }
`;

const PickerCon = styled.div`
  .ant-picker-input > input {
    font-size: var(--font-sm) !important;
  }
  .ant-picker-suffix {
    display: none;
  }
`;

const Icon = styled.i`
  font-size: var(--font-sm);
  color: var(--color-text-tertiary);
  margin-right: var(--space-2);
  &.icon-cancel {
    cursor: pointer;
    &:hover {
      color: var(--color-text-secondary);
    }
  }
  &.clearIcon {
    display: none;
    position: absolute;
    right: 0;
  }
`;

function removeDateLimit(control: FormControl) {
  control.advancedSetting!.min = undefined;
  control.advancedSetting!.max = undefined;
  control.advancedSetting!.allowweek = undefined;
  control.advancedSetting!.allowtime = undefined;
  (control.advancedSetting as { timeinterval?: string | undefined }).timeinterval = undefined;
}

export default function DateTime(props: QuickFilterInputProps) {
  const {
    control,
    dateRange,
    dateRangeType,
    value,
    minValue,
    maxValue,
    advancedSetting = {},
    onChange = () => {},
    appId,
  } = props;
  const filterType = props.filterType || FILTER_CONDITION_TYPE.DATE_BETWEEN;
  let dateOptions = DATE_TYPE.concat([[{ text: _l('指定时间'), value: 18 }]]);
  const [active, setActive] = useState<boolean>();
  const [pickerVisible, setPickerVisible] = useState<boolean | undefined>();

  if (dateRangeType) {
    control.advancedSetting!.showtype = String(dateRangeType);
    if (includes(['3', '4', '5'], String(dateRangeType))) {
      control.type = 15;
    }
  }

  removeDateLimit(control);
  const showType = _.get(control, 'advancedSetting.showtype');
  const parsedDateRange = safeParse((advancedSetting as { daterange?: string }).daterange, 'array');
  const allowedDateRange = _.isArray(parsedDateRange) ? parsedDateRange : [];

  const showDatePicker = dateRange === 18 || (_.isEmpty(allowedDateRange) && dateRange === 0);
  const isEmpty =
    dateRange === 18
      ? filterType === FILTER_CONDITION_TYPE.DATE_BETWEEN
        ? !(minValue && maxValue)
        : !value
      : !dateRange;
  const showValueFormat = getShowFormat(control);
  const valueFormat = getDatePickerConfigs(control).formatMode;
  const timeFormat = showValueFormat.split(' ')[1];

  if (_.includes(['4', '5'], showType)) {
    dateOptions = dateOptions
      .map(options =>
        options.filter(o =>
          _.includes(showType === '5' ? [15, 16, 17, 18] : [7, 8, 9, 12, 13, 14, 15, 16, 17, 18], o.value),
        ),
      )
      .filter(options => options.length);
  }

  const dropdownData = dateOptions.map(os => os.filter(o => _.includes(allowedDateRange.concat(18), o.value)));
  let pickerComp: React.JSX.Element | null = null;

  if (showDatePicker) {
    if (filterType === FILTER_CONDITION_TYPE.DATE_BETWEEN) {
      pickerComp = (
        <PickerCon>
          <MdAntDateRangePicker
            className="customAntPicker"
            value={minValue && maxValue ? [moment(minValue, valueFormat), moment(maxValue, valueFormat)] : []}
            showTime={
              timeFormat
                ? {
                    format: timeFormat,
                    defaultValue: [moment('00:00:00', 'HH:mm:ss'), moment('23:59:59', 'HH:mm:ss')],
                  }
                : false
            }
            picker={getPicker(showType)}
            format={showValueFormat}
            open={pickerVisible}
            onOpenChange={setPickerVisible}
            onChange={(moments: (import('moment').Moment | null)[] | null) => {
              setPickerVisible(false);
              if (!moments || !_.isArray(moments)) {
                moments = [];
              }

              onChange({
                dateRange: 18,
                filterType: 31,
                minValue: (moments[0] && moments[0].format(valueFormat)) as string | undefined,
                maxValue: (moments[1] && moments[1].format(valueFormat)) as string | undefined,
              });
            }}
          />
        </PickerCon>
      );
    } else {
      pickerComp = (
        <PickerCon>
          <DatePicker
            {...{
              ...control,
              advancedSetting: {
                ...control.advancedSetting,
                showtimezone: '0',
                timezonetype: '1',
              },
            }}
            showTime={!!timeFormat}
            hideIcon={true}
            value={value && moment(value as import('moment').MomentInput)}
            dropdownClassName="scrollInTable"
            showDatePicker={pickerVisible}
            onChange={(date: import('moment').MomentInput) => {
              onChange({
                dateRange: 18,
                filterType: filterType || FILTER_CONDITION_TYPE.DATEENUM,
                value: moment(date).format(valueFormat),
                dateRangeType,
              });
            }}
            notConvertZone={true}
          />
        </PickerCon>
      );
    }
  }

  return (
    <Con className={cx({ active, isEmpty })}>
      <Content className={cx({ isEmpty })}>
        {pickerComp ||
          (_.find(_.flatten(dropdownData), o => o.value === dateRange) || isEmpty ? (
            <Dropdown
              isAppendToBody
              value={dateRange}
              data={dropdownData}
              onChange={newValue => {
                const change = {
                  filterType: props.originalFilterType || filterType || FILTER_CONDITION_TYPE.DATEENUM,
                  dateRange: newValue,
                  minValue: undefined,
                  maxValue: undefined,
                  dateRangeType,
                };

                if (newValue === 18) {
                  setPickerVisible(true);
                }

                onChange(change);
              }}
              onVisibleChange={setActive}
            />
          ) : (
            <span className="mLeft8" style={{ color: 'var(--color-error-text)' }}>
              {_l('已删除')}
            </span>
          ))}
        <TimeZoneTag appId={appId} />
      </Content>
      {pickerComp && (
        <Icon
          className={cx('icon', minValue || maxValue ? 'icon-cancel' : 'icon-event')}
          onClick={() => {
            onChange({ dateRange: 0, minValue: undefined, maxValue: undefined });
          }}
        />
      )}
      {isEmpty && dateRange === 18 && (
        <Icon
          className="icon icon-arrow-down-border backIcon"
          onClick={() => {
            onChange({ dateRange: 0, minValue: undefined, maxValue: undefined, value: undefined });
          }}
        />
      )}
      {!isEmpty && (
        <Icon
          className="icon icon-cancel clearIcon"
          onClick={() => {
            onChange({ dateRange: 0, minValue: undefined, maxValue: undefined, value: undefined });
          }}
        />
      )}
    </Con>
  );
}

DateTime.propTypes = {
  dateRange: string,
  advancedSetting: shape({}),
  minValue: string,
  maxValue: string,
  onChange: func,
};
