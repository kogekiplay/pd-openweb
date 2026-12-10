import type { CSSProperties } from 'react';
import { Divider } from 'antd';
import type { DividerProps } from 'antd';
import cx from 'classnames';
import PropTypes from 'prop-types';

interface SplitterProps extends Omit<DividerProps, 'children'> {
  /** Legacy attribute merged into the separator style. */
  inlineStyle?: CSSProperties | undefined;
}

function Splitter({ className, style, inlineStyle, ...rest }: SplitterProps) {
  return (
    <Divider
      {...rest}
      className={cx(className, 'ming Splitter')}
      style={{ margin: 0, borderBlockStartColor: 'var(--color-border-tertiary)', ...inlineStyle, ...style }}
    />
  );
}

Splitter.propTypes = {
  /**
   * 分割线的类名
   */
  className: PropTypes.string,
};

export default Splitter;
