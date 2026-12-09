import { LeftOutlined, RightOutlined } from '@ant-design/icons';
import { Pagination as AntdPagination, Button, Select } from 'antd';
import type { PaginationProps as AntdPaginationProps } from 'antd';
import cx from 'classnames';
import styled from 'styled-components';

const CountText = styled.span`
  display: inline-flex;
  align-items: center;
  padding: 0 var(--space-2);
  font-size: var(--font-sm);
  color: var(--color-text-secondary);
  white-space: nowrap;
`;

const AbnormalCon = styled.div`
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--font-sm);
  color: var(--color-text-secondary);
  white-space: nowrap;
`;

export const WORKSHEET_PAGE_SIZE_OPTIONS = [20, 25, 30, 50, 100, 200, 500, 1000, 2000] as const;

export function buildWorksheetPageSizeOptions(pageSize?: number): number[] {
  if (
    typeof pageSize !== 'number' ||
    !Number.isInteger(pageSize) ||
    pageSize <= 0 ||
    (WORKSHEET_PAGE_SIZE_OPTIONS as readonly number[]).includes(pageSize)
  ) {
    return [...WORKSHEET_PAGE_SIZE_OPTIONS];
  }
  return [...WORKSHEET_PAGE_SIZE_OPTIONS, pageSize].sort((a, b) => a - b);
}

export interface WorksheetPaginationProps {
  appendToBody?: boolean | undefined;
  disabled?: boolean | undefined;
  abnormalMode?: boolean | undefined;
  className?: string | undefined;
  allowChangePageSize?: boolean | undefined;
  pageIndex?: number | undefined;
  pageSize?: number | undefined;
  allCount?: number | undefined;
  showCount?: boolean | undefined;
  countForShow?: number | undefined;
  onlyShowCount?: boolean | string | undefined;
  maxCount?: number | undefined;
  onPrev?: (() => void) | undefined;
  onNext?: (() => void) | undefined;
  changePageIndex?: ((pageIndex: number) => void) | undefined;
  // 兼容存量调用方（SelectDialog / RelateRecordTable/Operate 直接透传给 localStorage.setItem，
  // 以及 SheetFooter 传入二参必填的 redux action），保持全仓 strict 0 新增诊断
  changePageSize?: { bivarianceHack(pageSize: any, pageIndex?: number): void }['bivarianceHack'] | undefined;
  /** 'bar' = 底部分页条完整形态；缺省 = 顶栏紧凑形态 */
  layout?: 'bar' | 'compact' | string | undefined;
}

export default function Pagination(props: WorksheetPaginationProps) {
  const {
    disabled = false,
    abnormalMode = false,
    className,
    allowChangePageSize = true,
    pageIndex = 1,
    pageSize = 50,
    allCount = 0,
    showCount = true,
    countForShow,
    onlyShowCount,
    maxCount,
    onPrev,
    onNext,
    changePageIndex,
    changePageSize,
    layout,
  } = props;

  const displayCount =
    typeof countForShow === 'number' ? countForShow : typeof allCount === 'number' ? allCount : 0;
  const currentPage = typeof pageIndex === 'number' && pageIndex > 0 ? pageIndex : 1;
  const safePageSize = typeof pageSize === 'number' && pageSize > 0 ? pageSize : 50;
  const mergedOptions = buildWorksheetPageSizeOptions(safePageSize);
  const hasPaginationClass = Boolean(className && /\bpagination\b/.test(className));
  const rootClassName = hasPaginationClass ? (className as string) : cx('pagination', className);
  const isDisabled = Boolean(disabled);
  const canChangePageSize = Boolean(allowChangePageSize) && !isDisabled;

  if (onlyShowCount) {
    return <CountText className={rootClassName}>{_l('共 %0 条', displayCount)}</CountText>;
  }

  if (typeof maxCount === 'number' && maxCount > 0) {
    return <CountText className={rootClassName}>{_l('共 %0 条', Math.min(displayCount, maxCount))}</CountText>;
  }

  if (!displayCount && !abnormalMode) {
    return <CountText className={rootClassName}>{_l('共 %0 条', 0)}</CountText>;
  }

  if (abnormalMode) {
    return (
      <AbnormalCon className={rootClassName}>
        <Button
          size="small"
          type="text"
          aria-label={_l('上一页')}
          icon={<LeftOutlined />}
          disabled={isDisabled || currentPage <= 1}
          onClick={() => {
            if (isDisabled || currentPage <= 1) return;
            if (onPrev) {
              onPrev();
            } else {
              changePageIndex?.(currentPage - 1);
            }
          }}
        />
        <span>{_l('第%0页', currentPage)}</span>
        <Button
          size="small"
          type="text"
          aria-label={_l('下一页')}
          icon={<RightOutlined />}
          disabled={isDisabled}
          onClick={() => {
            if (isDisabled) return;
            if (onNext) {
              onNext();
            } else {
              changePageIndex?.(currentPage + 1);
            }
          }}
        />
        {canChangePageSize && (
          <Select<number>
            size="small"
            value={safePageSize}
            showSearch={false}
            popupMatchSelectWidth={false}
            getPopupContainer={() => document.body}
            options={mergedOptions.map(size => ({
              value: size,
              label: `${size} ${_l('条/页')}`,
            }))}
            onChange={nextSize => {
              if (nextSize && nextSize !== safePageSize) {
                changePageSize?.(nextSize);
              }
            }}
          />
        )}
      </AbnormalCon>
    );
  }

  const showSizeChanger: AntdPaginationProps['showSizeChanger'] = canChangePageSize
    ? { showSearch: false, getPopupContainer: () => document.body }
    : false;

  const handleChange: NonNullable<AntdPaginationProps['onChange']> = (nextPage, nextPageSize) => {
    if (nextPageSize && nextPageSize !== safePageSize) {
      changePageSize?.(nextPageSize);
      return;
    }
    if (nextPage === currentPage - 1 && onPrev) {
      onPrev();
      return;
    }
    if (nextPage === currentPage + 1 && onNext) {
      onNext();
      return;
    }
    if (nextPage !== currentPage) {
      changePageIndex?.(nextPage);
    }
  };

  const showTotalProp = showCount === false ? {} : { showTotal: (total: number) => _l('共 %0 条', total) };

  if (layout === 'bar') {
    return (
      <AntdPagination
        className={rootClassName}
        current={currentPage}
        pageSize={safePageSize}
        total={displayCount}
        disabled={isDisabled}
        pageSizeOptions={mergedOptions}
        showSizeChanger={showSizeChanger}
        showQuickJumper={!isDisabled}
        onChange={handleChange}
        {...showTotalProp}
      />
    );
  }

  return (
    <AntdPagination
      className={rootClassName}
      simple
      size="small"
      current={currentPage}
      pageSize={safePageSize}
      total={displayCount}
      disabled={isDisabled}
      pageSizeOptions={mergedOptions}
      showSizeChanger={showSizeChanger}
      onChange={handleChange}
      {...showTotalProp}
    />
  );
}
