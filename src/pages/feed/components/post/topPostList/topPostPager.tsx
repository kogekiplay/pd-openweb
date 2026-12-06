import cx from 'classnames';
import _ from 'lodash';
import PropTypes from 'prop-types';

/**
 * 置顶动态列表的分页器
 */
function TopPostPager(props: { pageCount: number; pageIndex: number; handleChangeItem: (index: number) => void }) {
  return (
    <div className="postHeader topPostPager">
      <div className="InlineBlock colorPrimary">{_l('置顶动态') /* 置顶动态*/}</div>
      <ul className="InlineBlock">
        {(_.chain(props.pageCount)
          .times()
          .map(n => (
            <li
              className={cx('InlineBlock', {
                colorPrimary: n === props.pageIndex,
                Bold: n === props.pageIndex,
              })}
              key={n}
              onClick={() => props.handleChangeItem(n)}
            >
              {n + 1}
            </li>
          )) as unknown as import('react').ReactNode)}
      </ul>
    </div>
  );
}

TopPostPager.propTypes = {
  pageIndex: PropTypes.number.isRequired,
  pageCount: PropTypes.number.isRequired,
  handleChangeItem: PropTypes.func.isRequired,
};

export default TopPostPager;
