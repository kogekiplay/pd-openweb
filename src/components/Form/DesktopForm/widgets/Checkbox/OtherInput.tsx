import { useEffect, useRef, useState } from 'react';
import cx from 'classnames';
import { Textarea } from 'ming-ui';
import { getCheckAndOther } from '../../../core/utils';

const normalizeOtherValue = (value: string) => value.replace(/\r\n|\n/g, ' ');

export default function OtherInput(props: {
  options?: import('src/utils/controlTypes').ControlOption[] | undefined;
  [key: string]: any;
}) {
  const isOnCompositionRef = useRef(false);

  const {
    isSubList,
    type,
    advancedSetting = {},
    value,
    options,
    isSelect,
    className,
    disabled,
    fromFilter,
    onChange,
    changeValue = () => {},
  } = props;

  const { checkIds, otherValue } = getCheckAndOther(value);
  const [inputValue, setInputValue] = useState(() => normalizeOtherValue(otherValue));

  useEffect(() => {
    setInputValue(normalizeOtherValue(otherValue));
  }, [otherValue]);

  const handleChange = (checkIds: string[], value: string) => {
    const newValues = checkIds.map(i => (i === 'other' && value ? `other:${value}` : i));
    onChange(JSON.stringify(newValues));
    changeValue(value);
  };

  if (fromFilter || (disabled && !otherValue)) return null;

  const noDelOptions = options!.filter(i => !i.isDeleted);

  const compositionOptions = {
    onCompositionStart: () => (isOnCompositionRef.current = true),
    onCompositionEnd: (event: React.CompositionEvent<HTMLTextAreaElement>) => {
      if (event.type === 'compositionend') {
        isOnCompositionRef.current = false;
      }

      // 谷歌浏览器：compositionstart onChange compositionend
      // 火狐浏览器：compositionstart compositionend onChange
      if (window.isChrome) {
        const nextVal = event.currentTarget.value;
        setInputValue(nextVal);
        handleChange(checkIds, nextVal.trim());
      }
    },
  };

  if (checkIds.includes('other') && noDelOptions.find(i => i.key === 'other') && (!isSubList || type !== 10)) {
    return (
      <div className={className} style={isSelect || disabled ? {} : { paddingLeft: '26px' }}>
        <Textarea
          maxLength={200}
          disabled={disabled}
          className={cx('customFormControlBox customFormTextareaBox escclose', {
            mTop10: isSelect,
            'controlDisabled controlOtherDisabled': disabled,
          })}
          minHeight={36}
          maxHeight={400}
          spellCheck={false}
          value={inputValue}
          placeholder={advancedSetting.otherhint}
          onChange={nextVal => {
            setInputValue(nextVal);
            if (!isOnCompositionRef.current) {
              handleChange(checkIds, nextVal.trim());
            }
          }}
          onBlur={e => {
            handleChange(checkIds, e.target.value.trim());
          }}
          {...compositionOptions}
        />
      </div>
    );
  }

  return null;
}
