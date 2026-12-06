import type { CSSProperties, ReactNode } from 'react';
import cx from 'classnames';
import { AnimationWrap } from 'src/pages/worksheet/common/ViewConfig/style.jsx';

interface ButtonTabsProps<Value extends string | number> {
  value?: Value;
  disabled?: boolean;
  data: { text: ReactNode; value: Value }[];
  from?: string;
  className?: string;
  style?: CSSProperties;
  onChange: (value: Value) => void;
}

function ButtonTabs<Value extends string | number>(props: ButtonTabsProps<Value>) {
  const { value, disabled, data, from = '', className, style = {}, onChange } = props;

  const handleChange = (newValue: Value) => {
    if (disabled) return;

    onChange(newValue);
  };

  return (
    <AnimationWrap className={cx(className, { disabled: disabled })} style={style}>
      {data.map(item => {
        return (
          <li
            className={cx('animaItem overflow_ellipsis', { active: value === item.value })}
            style={{ padding: 'var(--space-2) 18px' }}
            key={`ButtonTabs-${from}-${item.value}`}
            onClick={() => handleChange(item.value)}
          >
            {item.text}
          </li>
        );
      })}
    </AnimationWrap>
  );
}

export default ButtonTabs;
