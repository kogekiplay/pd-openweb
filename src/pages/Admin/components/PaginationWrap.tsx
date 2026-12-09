import type { CSSProperties } from 'react';
import { Pagination } from 'antd';
import type { PaginationProps } from 'antd';

export interface PaginationWrapProps
  extends Omit<
    PaginationProps,
    'total' | 'pageSize' | 'current' | 'onChange' | 'className' | 'style' | 'showSizeChanger'
  > {
  className?: string | undefined;
  style?: CSSProperties | undefined;
  total?: number | undefined;
  count?: number | undefined;
  pageSize?: number | undefined;
  pageIndex?: number | undefined;
  current?: number | undefined;
  allowChangePageSize?: boolean | undefined;
  showSizeChanger?: PaginationProps['showSizeChanger'] | undefined;
  onChange?: ((page: number, pageSize: number) => void) | undefined;
}

export default function PaginationWrap(props: PaginationWrapProps) {
  const {
    className,
    style,
    total,
    count,
    pageSize = 50,
    pageIndex,
    current,
    allowChangePageSize,
    showSizeChanger,
    onShowSizeChange,
    onChange,
    align = 'center',
    hideOnSinglePage = true,
    ...rest
  } = props;

  const resolvedTotal = typeof total === 'number' ? total : typeof count === 'number' ? count : 0;
  const resolvedPageSize = typeof pageSize === 'number' && pageSize > 0 ? pageSize : 50;
  const resolvedCurrent =
    typeof current === 'number' && current > 0
      ? current
      : typeof pageIndex === 'number' && pageIndex > 0
        ? pageIndex
        : 1;
  const resolvedShowSizeChanger =
    showSizeChanger !== undefined ? showSizeChanger : Boolean(allowChangePageSize || onShowSizeChange);

  return (
    <Pagination
      {...rest}
      align={align}
      hideOnSinglePage={hideOnSinglePage}
      total={resolvedTotal}
      pageSize={resolvedPageSize}
      current={resolvedCurrent}
      showSizeChanger={resolvedShowSizeChanger}
      style={style ? { padding: 'var(--space-3)', ...style } : { padding: 'var(--space-3)' }}
      {...(className ? { className } : {})}
      {...(onChange ? { onChange } : {})}
      {...(onShowSizeChange ? { onShowSizeChange } : {})}
    />
  );
}
