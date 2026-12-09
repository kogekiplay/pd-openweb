import type { HTMLAttributes, ReactNode } from 'react';
import { Progress as AntdProgress } from 'antd';
import cx from 'classnames';

interface CircleProgressProps extends HTMLAttributes<HTMLDivElement> {
  diameter?: number | undefined;
  strokeWidth?: number | undefined;
  theme?: 'success' | 'warning' | 'danger' | 'primary' | undefined;
  percent?: number | undefined;
  format?: ((percent: number) => ReactNode) | undefined;
  foregroundColor?: string | undefined;
  backgroundColor?: string | undefined;
  isRound?: boolean | undefined;
  isAnimation?: boolean | undefined;
}

export default function CircleProgress({
  className,
  style,
  diameter = 132,
  theme = 'primary',
  percent = 0,
  format,
  strokeWidth = 6,
  foregroundColor,
  backgroundColor,
  isRound = true,
  isAnimation = true,
  ...other
}: CircleProgressProps) {
  const status = theme === 'success' ? 'success' : theme === 'danger' ? 'exception' : 'normal';
  const color = foregroundColor ?? (theme === 'warning' ? 'var(--color-warning)' : undefined);
  return (
    <AntdProgress
      {...other}
      {...(style === undefined ? {} : { style })}
      type="circle"
      className={cx('ming Progress Progress--circle', `Progress--${theme}`, className, {
        'Progress--circle-zero': percent === 0,
      })}
      size={diameter}
      percent={percent}
      strokeWidth={diameter > 0 ? (100 * strokeWidth) / diameter : 0}
      strokeLinecap={isRound ? 'round' : 'butt'}
      status={status}
      {...(color === undefined ? {} : { strokeColor: color })}
      {...(backgroundColor === undefined ? {} : { railColor: backgroundColor })}
      {...(isAnimation ? {} : { styles: { track: { transition: 'none' } } })}
      format={() => <span className="Progress--circle-content">{format ? format(percent) : `${percent}%`}</span>}
    />
  );
}
