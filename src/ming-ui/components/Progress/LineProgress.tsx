import type { HTMLAttributes } from 'react';
import { Progress as AntdProgress } from 'antd';
import cx from 'classnames';

interface LineProgressProps extends HTMLAttributes<HTMLDivElement> {
  theme?: 'success' | 'warning' | 'danger' | 'primary' | undefined;
  percent?: number | undefined;
  active?: boolean | undefined;
  backgroundColor?: string | undefined;
}

export default function LineProgress({
  className,
  style,
  theme = 'primary',
  percent = 0,
  active,
  backgroundColor,
  ...other
}: LineProgressProps) {
  const status = active ? 'active' : theme === 'success' ? 'success' : theme === 'danger' ? 'exception' : 'normal';
  return (
    <AntdProgress
      {...other}
      {...(style === undefined ? {} : { style })}
      type="line"
      size="small"
      showInfo={false}
      className={cx('ming Progress Progress--line', `Progress--${theme}`, className, { 'Progress--active': active })}
      percent={percent}
      status={status}
      {...(theme === 'warning' ? { strokeColor: 'var(--color-warning)' } : {})}
      {...(backgroundColor === undefined ? {} : { railColor: backgroundColor })}
    />
  );
}
