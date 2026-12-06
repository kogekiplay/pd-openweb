import { memo, useEffect, useRef, useState } from 'react';
import type { ChangeEvent, FocusEvent } from 'react';
import cx from 'classnames';
import _ from 'lodash';
import PropTypes from 'prop-types';
import { dealMaskValue } from 'src/pages/widgetConfig/widgetSetting/components/WidgetSecurity/util';
import type { FormControl } from 'src/utils/controlTypes';
import { ADD_EVENT_ENUM } from '../../../core/enum';
import ClearValueIcon, { CLEAR_ICON_SAFE_CLASS } from '../../components/ClearValueIcon';
import { FIELD_SIZE_OPTIONS } from '../../tools/config';

type EmailProps = {
  className?: string | undefined;
  hint?: string | undefined;
  value?: string | undefined;
  triggerCustomEvent?: ((event: typeof ADD_EVENT_ENUM.FOCUS) => void) | undefined;
  disabled?: boolean | undefined;
  formDisabled?: boolean | undefined;
  advancedSetting?: (FormControl['advancedSetting'] & { valuesize?: string | undefined }) | undefined;
  renderMaskContent?: (() => React.ReactNode) | undefined;
  handleMaskClick?: React.MouseEventHandler<HTMLSpanElement> | undefined;
  showMaskValue?: boolean | undefined;
  onChange: (value: string) => void;
  onBlur: (value: string) => void;
  [key: string]: unknown;
};

const Email = (props: EmailProps) => {
  const {
    className,
    hint,
    value = '',
    triggerCustomEvent,
    disabled,
    formDisabled,
    advancedSetting = {},
    renderMaskContent = () => {},
    handleMaskClick = () => {},
    showMaskValue = false,
  } = props;

  const getEditValue = () => {
    return value.replace(/ /g, '');
  };

  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [originValue, setOriginValue] = useState('');
  const [currentValue, setCurrentValue] = useState(getEditValue());
  const showClear = isEditing && !!currentValue;
  const fieldSize = FIELD_SIZE_OPTIONS[(advancedSetting.valuesize || '0') as `${keyof typeof FIELD_SIZE_OPTIONS}`];

  const getShowValue = () => {
    const value = getEditValue();
    return showMaskValue && value ? dealMaskValue({ ...props, value } as FormControl) : value || hint;
  };

  const onFocus = (event: FocusEvent<HTMLInputElement>) => {
    setOriginValue(event.target.value.trim());
    setIsEditing(true);

    if (_.isFunction(triggerCustomEvent)) {
      triggerCustomEvent(ADD_EVENT_ENUM.FOCUS);
    }
  };

  const onBlur = (event: FocusEvent<HTMLInputElement>) => {
    const trimValue = event.target.value.trim();

    debouncedOnChange.cancel();
    if (trimValue !== value) {
      props.onChange(trimValue);
    }

    setIsEditing(false);
    props.onBlur(originValue);
  };

  const handleControlClick = () => {
    if (disabled) return;

    setIsEditing(true);
    inputRef.current!.focus();
  };

  const debouncedOnChange = useRef(
    _.debounce((props: EmailProps, val: string) => {
      props.onChange(val);
    }, 300),
  ).current;

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const val = event.target.value;
    setCurrentValue(val);
    debouncedOnChange(props, val);
  };

  const clearValue = () => {
    debouncedOnChange.cancel();
    setCurrentValue('');
    props.onChange('');

    if (inputRef.current) {
      inputRef.current.focus();
    }
  };

  useEffect(() => {
    setCurrentValue(getEditValue());
  }, [value]);

  useEffect(() => {
    return () => {
      debouncedOnChange.cancel();
    };
  }, []);

  return (
    <div className={cx('Relative', { [CLEAR_ICON_SAFE_CLASS]: showClear })}>
      <div
        className={cx('customFormControlBox customFormControlInputView', {
          controlEditReadonly: !formDisabled && currentValue && disabled,
          controlDisabled: formDisabled,
        })}
        style={{
          zIndex: isEditing ? -1 : 1,
        }}
        onClick={handleControlClick}
      >
        <span
          className={cx({ overflowEllipsis: !currentValue, customFormPlaceholder: !currentValue })}
          onClick={handleMaskClick}
        >
          {getShowValue()}
          {renderMaskContent()}
        </span>
      </div>
      {!disabled && (
        <input
          name="email"
          autoComplete="off"
          type="text"
          className={cx('customFormControlBox', className)}
          value={currentValue}
          disabled={disabled}
          ref={inputRef}
          onChange={handleInputChange}
          onFocus={onFocus}
          onBlur={onBlur}
        />
      )}
      {showClear && <ClearValueIcon size={fieldSize} onClear={clearValue} />}
    </div>
  );
};

Email.propTypes = {
  className: PropTypes.string,
  hint: PropTypes.string,
  enumDefault: PropTypes.number,
  value: PropTypes.string,
  triggerCustomEvent: PropTypes.func,
  disabled: PropTypes.bool,
  formDisabled: PropTypes.bool,
  advancedSetting: PropTypes.object,
};

export default memo(Email, (prevProps, nextProps) => {
  return _.isEqual(
    _.pick(prevProps, ['value', 'disabled', 'formDisabled', 'showMaskValue']),
    _.pick(nextProps, ['value', 'disabled', 'formDisabled', 'showMaskValue']),
  );
});
