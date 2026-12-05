import cx from 'classnames';
import styled from 'styled-components';

const SkeletonWrap = styled.div`
  flex: 1;
  .wrap {
  }
  .title {
    width: 110px;
    height: 20px;
    margin-left: 5%;
    border-radius: var(--radius-md);
  }
  .app {
    width: 56px;
    height: 56px;
    border-radius: var(--radius-xl);
  }
  .appList {
    display: flex;
    flex-wrap: wrap;
  }

  .appSkeletonWrap {
    width: 25%;
    flex-shrink: 0;
    margin-top: var(--space-5);
  }
  .name {
    width: 56px;
    margin-top: var(--space-3);
    height: 13px;
    border-radius: var(--radius-xs);
    &.subName {
      width: 36px;
      margin-top: 6px;
    }
  }
  .skeletonItem {
    background-color: var(--color-border-secondary);
  }

  .billboards {
    height: 160px;
    margin: 0 var(--space-4) var(--space-8);
    background-color: var(--color-border-secondary);
    border-radius: var(--radius-md);
  }
`;

export default function AppGroupSkeleton() {
  return (
    <SkeletonWrap>
      <div className="billboards"></div>
      <div className="wrap">
        <div className="title skeletonItem"></div>
        <div className="appList">
          {Array.from({ length: 4 }).map((_, index) => {
            return (
              <div key={index} className="appSkeletonWrap flexColumn valignWrapper">
                <div className="app skeletonItem"></div>
                <div className="name skeletonItem"></div>
                <div className={cx('name subName skeletonItem', { Hidden: index === 1 || index === 2 })}></div>
              </div>
            );
          })}
        </div>
      </div>
    </SkeletonWrap>
  );
}
