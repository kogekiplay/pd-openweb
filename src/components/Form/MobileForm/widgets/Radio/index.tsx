import { memo } from 'react';
import cx from 'classnames';
import _ from 'lodash';
import PropTypes from 'prop-types';
import { Radio } from 'ming-ui';
import { getCheckAndOther } from '../../../core/utils';
import { CustomOptionCapsule } from '../../style';
import OtherInput from '../Checkbox/OtherInput';

interface RadioOption {
  key: string;
  value: string;
  color?: string | undefined;
  hide?: boolean | undefined;
  isDeleted?: boolean | undefined;
}
interface RadioWidgetProps {
  from?: number | undefined;
  width?: number | undefined;
  direction?: string | undefined;
  disabled?: boolean | undefined;
  value?: string | undefined;
  advancedSetting?: { direction?: string; readonlyshowall?: string } | undefined;
  enumDefault2?: number | undefined;
  options?: RadioOption[] | undefined;
  vertical?: boolean | undefined;
  onChange: (value: string) => void;
}

const RadioWidget = (props: RadioWidgetProps) => {
  const { disabled, value, advancedSetting = {}, enumDefault2, options, vertical } = props;
  const { direction = '2', readonlyshowall } = advancedSetting;
  const { checkIds } = getCheckAndOther(value);
  const readOnlyShow = readonlyshowall === '1' && disabled ? true : !disabled;
  const displayOptions = options!.filter(
    item => !item.isDeleted && (_.includes(checkIds, item.key) || (!item.hide && readOnlyShow)),
  );

  const renderItem = (item: RadioOption, checkIds: string[]) => {
    const { otherValue } = getCheckAndOther(value);
    const content = item.key === 'other' && otherValue && disabled ? otherValue : item.value;

    if (enumDefault2 === 1) {
      return <CustomOptionCapsule tagColor={item.color}>{content}</CustomOptionCapsule>;
    }

    return (
      <span style={{ background: checkIds.length > 1 ? 'var(--color-background-secondary)' : '' }}>{content}</span>
    );
  };

  const onChange = (key: string | undefined) => {
    const { checkIds } = getCheckAndOther(value);

    if (_.includes(checkIds, key)) {
      key = '';
    }

    props.onChange(JSON.stringify(key ? [key] : []));
  };

  const isHorizontal = direction === '0' || direction === '2';
  const isPlainOption = enumDefault2 !== 1 && !disabled && !vertical && isHorizontal;

  return (
    <div
      className={cx('customFormControlBox customFormControlNoBorder RadioGroupCon', {
        readonlyShowAll: disabled && readonlyshowall === '1',
        flexColumn: vertical,
        horizonArrangement: isHorizontal,
        verticalArrangement: direction === '1',
        isPlainOption,
      })}
    >
      {displayOptions.map((item, index: number) => {
        return (
          <div
            key={index}
            className="flexColumn"
            style={{ width: item.key === 'other' && checkIds.includes('other') && !disabled ? '100%' : 'auto' }}
          >
            <Radio
              key={index}
              disabled={disabled}
              text={renderItem(item, checkIds)}
              value={item.key}
              checked={_.includes(checkIds, item.key)}
              title={item.value}
              onClick={onChange}
            />
            {!disabled && item.key === 'other' && <OtherInput {...props} isSelect />}
          </div>
        );
      })}
    </div>
  );
};

RadioWidget.propTypes = {
  from: PropTypes.number,
  disabled: PropTypes.bool,
  options: PropTypes.any,
  value: PropTypes.string,
  enumDefault2: PropTypes.number,
  onChange: PropTypes.func,
  advancedSetting: PropTypes.object,
  width: PropTypes.number,
  direction: PropTypes.string,
  vertical: PropTypes.bool,
};

export default memo(RadioWidget, (prevProps, nextProps) => {
  return _.isEqual(
    _.pick(prevProps, ['value', 'width', 'disabled']),
    _.pick(nextProps, ['value', 'width', 'disabled']),
  );
});
