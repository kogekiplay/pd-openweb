import { Pagination } from 'antd';
import { func, number } from 'prop-types';

export interface SimplePaginationProps {
  count?: number | undefined;
  pageSize?: number | undefined;
  pageIndex?: number | undefined;
  onChange?: ((pageIndex: number) => void) | undefined;
}

export default function SimplePagination(props: SimplePaginationProps) {
  const { count = 0, pageSize = 200, pageIndex = 1, onChange } = props;
  const safePageSize = pageSize > 0 ? pageSize : 200;
  const safeTotal = count > 0 ? count : 0;
  const totalPages = Math.max(1, Math.ceil(safeTotal / safePageSize));
  const safeCurrent = Math.min(Math.max(1, Math.trunc(pageIndex) || 1), totalPages);

  return (
    <Pagination
      simple
      size="small"
      current={safeCurrent}
      pageSize={safePageSize}
      total={safeTotal}
      showSizeChanger={false}
      onChange={page => onChange?.(page)}
    />
  );
}

SimplePagination.propTypes = {
  count: number,
  pageSize: number,
  pageIndex: number,
  onChange: func,
};
