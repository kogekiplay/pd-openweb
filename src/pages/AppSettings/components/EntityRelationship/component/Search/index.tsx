import { useEffect, useState } from 'react';
import { Input } from 'antd';
import cx from 'classnames';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import ClickAway from 'ming-ui/components/ClickAway';
import { getTranslateInfo } from 'src/utils/app';

const Wrap = styled.div`
  position: relative;
  .searchWorksheet {
    width: 180px;
    height: 36px;
    box-shadow: var(--shadow-md);
    border-radius: var(--radius-pill);
    border: none;
  }
  .optionList {
    position: absolute;
    top: 40px;
    left: 0;
    width: 180px;
    padding: 6px 0;
    font-size: var(--font-sm);
    background: var(--color-background-card);
    max-height: 189px;
    overflow-y: scroll;
    box-shadow: var(--shadow-lg);
    border-radius: var(--radius-sm);
    li {
      height: 36px;
      line-height: 36px;
      padding: 0 17px;
      &:hover,
      &.current {
        background: var(--color-background-hover);
      }
    }
  }
  .emptyWrap {
    height: 36px;
    text-align: center;
    line-height: 36px;
  }
`;

type SearchSheet = { worksheetId: string; worksheetName?: string };
type SearchProps = {
  list: SearchSheet[];
  appId: string;
  openList?: boolean;
  className?: string;
  warpClassName?: string;
  onClick: (id: string) => void;
  setOpenList: (open: boolean) => void;
};

function Search(props: SearchProps) {
  const { list, appId, openList, className = '', onClick, setOpenList } = props;

  const [options, setOptions] = useState<Array<{ value: string; label: string }>>([]);
  const [searchValue, setSearchValue] = useState('');

  useEffect(() => {
    setOptions(
      list.map(l => {
        return {
          value: l.worksheetId,
          label: getTranslateInfo(appId, null, l.worksheetId).name || l.worksheetName!,
        };
      }),
    );
  }, [list]);

  const clickWorksheet = (id: string) => {
    onClick(id);
    setOpenList(false);
  };

  return (
    <Wrap className={className}>
      <Input
        className="searchWorksheet Font14"
        size="large"
        prefix={<Icon icon="search" className="textTertiary Font18" />}
        value={searchValue}
        placeholder={_l('搜索工作表')}
        onChange={e => setSearchValue(e.target.value.trim())}
        onFocus={() => !openList && setOpenList(true)}
      />
      <ul className={cx('optionList', { hide: !openList })}>
        {options
          .filter(l => l.label.toLowerCase().includes(searchValue.toLowerCase()))
          .map(l => {
            return (
              <li
                className="overflow_ellipsis textPrimary Hand"
                key={`erSearchItem-${l.value}`}
                onClick={() => clickWorksheet(l.value)}
              >
                {l.label}
              </li>
            );
          })}
        {options.filter(l => l.label.toLowerCase().includes(searchValue.toLowerCase())).length === 0 && (
          <div className="emptyWrap Font13 textTertiary">{_l('无匹配结果')}</div>
        )}
      </ul>
    </Wrap>
  );
}

export default ClickAway.wrap(Search);
