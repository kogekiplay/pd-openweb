import { Fragment } from 'react';
import { Select } from 'antd';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import {
  DATE_FILTER_TYPE,
  DATE_GRANULARITY_TYPE,
  DATE_RANGE,
  DIRECTION_TYPE,
  getDateRangeTypeListByShowtype,
  getDefaultDateRangeType,
  GROUP_FILTER_TYPE,
  NUMBER_FILTER_TYPE,
  OPTIONS_ALLOWITEM,
  RELA_FILTER_TYPE,
  SHOW_RELATE_TYPE,
  TEXT_FILTER_TYPE,
} from 'worksheet/common/ViewConfig/components/fastFilter/util';
import DateTimeDataRange from 'src/pages/worksheet/common/ViewConfig/components/fastFilter/DateTimeDataRange';
import { FILTER_CONDITION_TYPE } from 'src/pages/worksheet/common/WorkSheetFilter/enum';

const RadioWrap = styled.div`
  border-radius: var(--radius-sm);
  padding: 3px;
  background-color: var(--color-background-disabled);
  > div {
    justify-content: center;
    box-sizing: border-box;
    padding: var(--space-1) 10px;
    color: var(--color-text-secondary);
    font-size: var(--font-sm);
    cursor: pointer;
    &.active {
      color: var(--color-primary-text);
      font-weight: bold;
      border-radius: var(--radius-sm);
      background-color: var(--color-background-primary);
    }
  }
`;

type FilterSettings = {
  filterType?: number | undefined;
  dateRangeType?: number | undefined;
  advancedSetting?: Record<string, string | undefined> | undefined;
  [key: string]: unknown;
};
type FilterOption = { value: number | string; text: string; txt?: string | undefined };
type SettingDrop = { key: string; default: string | number; txt?: string | undefined; types: FilterOption[] };
type FilterSettingProps = {
  filter: FilterSettings;
  setFilter(value: FilterSettings): void;
  firstControlData: import('src/utils/controlTypes').FormControl;
  dataType: number;
};

export default function FilterSetting(props: FilterSettingProps) {
  const { filter, setFilter, firstControlData } = props;
  const { advancedSetting = {} } = filter;
  const { dataType } = props;

  const getDaterange = () => {
    let daterange: (string | number)[] = advancedSetting['daterange'] as unknown as (string | number)[];

    try {
      daterange = JSON.parse(daterange as unknown as string);
    } catch (error) {
      console.log(error);
      daterange = [];
    }

    return daterange;
  };

  const changeAdvancedSetting = (data: Record<string, string | undefined> | (string | number)[], otherData: FilterSettings = {}) => {
    setFilter({
      ...otherData,
      advancedSetting: {
        ...advancedSetting,
        ...(data as Record<string, string | undefined>),
      },
    });
  };

  const renderDrop = (data: SettingDrop) => {
    const value = filter[data.key];
    let types = data.types;

    if (['dateRangeType'].includes(data.key)) {
      types = getDateRangeTypeListByShowtype(
        (firstControlData.originType || firstControlData.type) === 38
          ? _.get(firstControlData, 'unit')
          : _.get(firstControlData, 'advancedSetting.showtype'),
      );
    }

    const handleChange = (value: number | string) => {
      const param: FilterSettings = { [data.key]: value };

      if (data.key === 'filterType') {
        param.dateRangeType =
          value !== FILTER_CONDITION_TYPE.DATEENUM ? undefined : getDefaultDateRangeType(firstControlData);
        param.advancedSetting = {
          ...advancedSetting,
          daterange: '[]',
        };
      }

      if (data.key === 'dateRangeType') {
        param.advancedSetting = {
          ...advancedSetting,
          daterange: '[]',
        };
      }

      setFilter(param);
    };

    return (
      <Fragment>
        <div className="textPrimary Font13 mBottom8 Font13">{data.txt}</div>
        {data.key === 'filterType' ? (
          <Select
            className="customPageSelect mBottom12 w100"
            value={value || data.default}
            suffixIcon={<Icon icon="expand_more" className="textTertiary Font20" />}
            onChange={value => {
              handleChange(value as number | string);
            }}
          >
            {types.map(item => (
              <Select.Option
                className="selectOptionWrapper"
                disabled={firstControlData['encryId'] ? item.value !== FILTER_CONDITION_TYPE.EQ : false}
                key={item.value}
                value={item.value}
              >
                <div className="valignWrapper h100 w100">
                  <span className="mLeft5 Font13 ellipsis">{item.text}</span>
                </div>
              </Select.Option>
            ))}
          </Select>
        ) : (
          <RadioWrap className="valignWrapper mBottom12">
            {types.map(item => (
              <div
                key={item.value}
                className={cx('valignWrapper flex', { active: item.value == (value || data.default) })}
                onClick={() => {
                  handleChange(item.value);
                }}
              >
                {item.text}
              </div>
            ))}
          </RadioWrap>
        )}
        {data.key === 'filterType' && firstControlData.encryId && (
          <div className="textSecondary mBottom12">
            {_l('当前字段已加密，只支持按照')}
            {((types.find(o => o.value === FILTER_CONDITION_TYPE.EQ) || {}) as Partial<FilterOption>).text}
          </div>
        )}
      </Fragment>
    );
  };

  const renderShowType = (data: SettingDrop) => {
    return (
      <Fragment>
        <div className="textPrimary Font13 mBottom8 Font13">{data.txt}</div>
        <RadioWrap className="valignWrapper mBottom12">
          {data.types.map(item => (
            <div
              key={item.value}
              className={cx('valignWrapper flex', {
                active: item.value == (advancedSetting[data.key] || data.default),
              })}
              onClick={() => {
                const result = {
                  [data.key]: _.toString(item.value),
                };

                if (data.key === 'allowitem' && item.value === 1) {
                  changeAdvancedSetting(result, {
                    values: [],
                    showDefsource: undefined,
                  });
                } else {
                  changeAdvancedSetting(result);
                }
              }}
            >
              {item.text}
              {item.txt && (
                <Tooltip title={item.txt}>
                  <Icon className="mLeft5" icon="info" />
                </Tooltip>
              )}
            </div>
          ))}
        </RadioWrap>
      </Fragment>
    );
  };

  const renderTimeType = () => {
    const dateRangeType = _.get(filter, 'dateRangeType') || '';

    const getShowTypeForDataRange = () => {
      const type = firstControlData.originType || firstControlData.type;

      if (type === 38) {
        return _.get(firstControlData, 'unit');
      }

      return _.get(firstControlData, 'advancedSetting.showtype') || '';
    };

    return (
      <DateTimeDataRange
        daterange={getDaterange()}
        dateRangeType={dateRangeType}
        showType={getShowTypeForDataRange()}
        key={`${_.get(firstControlData, 'advancedSetting.daterange')}_${dateRangeType}`}
        onChange={data => {
          changeAdvancedSetting(data);
        }}
      />
    );
  };

  return (
    <Fragment>
      <div className="valignWrapper mBottom10">
        <div className="flex Font13 bold">{_l('筛选设置')}</div>
      </div>
      {[TEXT_FILTER_TYPE, RELA_FILTER_TYPE, GROUP_FILTER_TYPE, NUMBER_FILTER_TYPE, DATE_FILTER_TYPE].map(o => {
        if (o.keys.includes(dataType)) {
          return renderDrop(o);
        }
        return undefined;
      })}
      {DATE_GRANULARITY_TYPE.keys.includes(dataType) &&
        [FILTER_CONDITION_TYPE.DATEENUM].includes(filter.filterType!) &&
        renderDrop(DATE_GRANULARITY_TYPE)}
      {[OPTIONS_ALLOWITEM, DIRECTION_TYPE, SHOW_RELATE_TYPE].map(o => {
        if (o.keys.includes(dataType)) {
          return renderShowType(o);
        }
        return undefined;
      })}
      {DATE_RANGE.keys.includes(dataType) && renderTimeType()}
    </Fragment>
  );
}
