import { forwardRef, memo, useEffect, useImperativeHandle, useRef, useState } from 'react';
import _ from 'lodash';
import PropTypes from 'prop-types';
import styled from 'styled-components';
import { Icon } from 'ming-ui';

const SearchWrapper = styled.div`
  display: flex;
  align-items: center;
  padding: 7px 10px;
  margin: 10px 15px;
  background-color: var(--color-background-tertiary);
  border-radius: var(--radius-pill);

  input {
    width: 100%;
    border: 0;
    padding: 0 5px;
    background-color: inherit;
  }

  .icon-h5_search {
    font-size: var(--font-md);
    color: var(--color-text-secondary);
  }
  .icon-workflow_cancel {
    position: relative;
    font-size: 15px;
    color: var(--color-text-tertiary);
    &::after {
      content: '';
      position: absolute;
      inset: -10px;
    }
  }
`;

interface MobileSearchProps {
  placeholder?: string | undefined;
  /** 停止输入 600ms 后、或按回车时回调，参数是当前关键字 */
  onSearch?: ((keywords: string) => void) | undefined;
}

/** ref 上能读到当前输入框里的关键字 */
export interface MobileSearchHandle {
  keywords: string;
}

const MobileSearch = forwardRef<MobileSearchHandle, MobileSearchProps>((props, ref) => {
  const { placeholder, onSearch = () => {} } = props;
  const isFirstRun = useRef(true);
  const latestOnSearch = useRef(onSearch);
  const [keywords, setKeywords] = useState('');

  const debouncedSearch = useRef(
    _.debounce((kw: string) => {
      latestOnSearch.current(kw);
    }, 600),
  ).current;

  useEffect(() => {
    latestOnSearch.current = onSearch;
  }, [onSearch]);

  useEffect(() => {
    if (isFirstRun.current) {
      isFirstRun.current = false;
      return;
    }

    debouncedSearch(keywords);
  }, [debouncedSearch, keywords]);

  useEffect(() => {
    return () => {
      debouncedSearch.cancel();
    };
  }, [debouncedSearch]);

  useImperativeHandle(ref, () => ({
    keywords,
  }));

  return (
    <SearchWrapper className="popupSearchWrapper">
      <Icon icon="h5_search" />
      <form action="#" className="flex" onSubmit={e => e.preventDefault()}>
        <input
          name="mobileSearch"
          autoComplete="off"
          type="search"
          placeholder={placeholder || _l('搜索')}
          className="Font14"
          value={keywords}
          onChange={event => setKeywords(event.target.value)}
          onKeyDown={event => {
            event.key === 'Enter' && onSearch(keywords);
          }}
        />
      </form>
      {keywords && (
        <Icon icon="workflow_cancel" onMouseDown={event => event.preventDefault()} onClick={() => setKeywords('')} />
      )}
    </SearchWrapper>
  );
});

MobileSearch.propTypes = {
  placeholder: PropTypes.string,
  onSearch: PropTypes.func,
};

export default memo(MobileSearch);
