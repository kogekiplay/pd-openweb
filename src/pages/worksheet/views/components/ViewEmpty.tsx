import { isEmpty } from 'lodash';
import styled from 'styled-components';
import { browserIsMobile } from 'src/utils/common';
import withoutRows from './assets/withoutRows.png';
import { Icon } from 'ming-ui';

const ViewEmptyWrap = styled.div`
  width: 100%;
  height: 100%;
  justify-content: center;
  &.empty {
    &:hover {
      color: var(--color-primary-text);
    }
  }
  .iconCon {
    width: 120px;
    height: 120px;
    margin: 0 auto;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 50%;
    background-color: var(--color-overlay-ink-4);
    i {
      color: var(--color-text-tertiary);
      font-size: 70px;
    }
  }
  p {
    text-align: center;
    margin-top: var(--space-5);
    color: var(--color-text-tertiary);
    font-size: 15px;
  }
`;

const MobileViewEmpty = styled.div`
  width: 100%;
  height: 100%;
`;

const STATUS_INFO = {
  empty: { text: _l('暂未添加记录'), icon: 'draft-box' },
  filter: { text: _l('没有符合条件的记录'), icon: 'draft-box' },
  search: { text: _l('没有搜索结果'), icon: 'search' },
};

type ViewEmptyProps = {
  filters?: { keyWords?: string | undefined; filterControls?: unknown } | undefined;
  viewFilter?: unknown[] | undefined;
};

export default function ViewEmpty({ filters = {}, viewFilter = [] }: ViewEmptyProps) {
  const getStatus = () => {
    if (filters.keyWords) return 'search';
    if (!isEmpty(filters.filterControls)) return 'filter';
    if (!isEmpty(viewFilter)) return 'filter';
    return 'empty';
  };

  const status = getStatus();
  const { icon, text } = STATUS_INFO[status];
  const isMobile = browserIsMobile();

  if (isMobile) {
    return (
      <MobileViewEmpty>
        <div className="withoutRows flexColumn alignItemsCenter justifyContentCenter">
          <img className="img" src={withoutRows} />
          <div className="text mTop10">{text || _l('此视图下暂无记录')}</div>
        </div>
      </MobileViewEmpty>
    );
  }

  return (
    <ViewEmptyWrap className={status + ' flexColumn'}>
      <div className="iconCon">
        <Icon icon={icon} />
      </div>
      <p>{text}</p>
    </ViewEmptyWrap>
  );
}
