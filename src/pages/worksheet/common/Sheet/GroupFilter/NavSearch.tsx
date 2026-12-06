import React, { useEffect, useMemo, useRef } from 'react';
import cx from 'classnames';
import _ from 'lodash';
import { Icon } from 'ming-ui';

interface NavSearchProps {
  isOpenGroup: boolean;
  keywords?: string | undefined;
  setKeywords: (value: string) => void;
  updateFilter: (value: string) => void;
  changeGroupStatus: (value: boolean) => void;
}

export default function (props: NavSearchProps) {
  const { isOpenGroup, keywords, setKeywords, updateFilter } = props;
  const inputRef = useRef<HTMLInputElement | null>(null);
  const handleSearch = useMemo(
    () =>
      _.debounce((value: string) => {
        setKeywords(value.trim());
        updateFilter('');
      }, 500),
    [],
  );
  useEffect(() => () => handleSearch.cancel(), [handleSearch]);

  return (
    <div
      className={cx('searchBar flexRow', {
        pAll0: !isOpenGroup,
        TxtCenter: !isOpenGroup,
      })}
    >
      {isOpenGroup && (
        <React.Fragment>
          <Icon icon="search" />
          <input
            name="groupFilterNavSearch"
            autoComplete="off"
            type="text"
            ref={inputRef}
            placeholder={_l('搜索')}
            className={cx('flex', { placeholderColor: !keywords })}
            onChange={e => handleSearch(e.target.value)}
          />
        </React.Fragment>
      )}
      {keywords && (
        <Icon
          icon="cancel"
          className="Hand"
          onClick={() => {
            handleSearch.cancel();
            setKeywords('');
            updateFilter('');
            if (inputRef.current) inputRef.current.value = '';
          }}
        />
      )}
      {!keywords && (
        <Icon
          icon={!isOpenGroup ? 'next-02' : 'back-02'}
          className={cx('Font12 Hand LineHeight34', {
            pLeft9: !isOpenGroup,
          })}
          onClick={() => {
            props.changeGroupStatus(!isOpenGroup);
          }}
        />
      )}
    </div>
  );
}
