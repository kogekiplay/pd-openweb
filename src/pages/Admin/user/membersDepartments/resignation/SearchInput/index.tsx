import { useEffect, useState } from 'react';
import styled from 'styled-components';
import { Icon } from 'ming-ui';

const SearchWrap = styled.div`
  display: flex;
  width: 197px;
  height: 32px;
  padding: 9px 10px;
  box-sizing: border-box;
  background: var(--color-background-secondary);
  border-radius: var(--radius-pill);
  input {
    background: var(--color-background-secondary);
    border: none;
  }
`;

type SearchInputProps = {
  className?: string | undefined;
  placeholder?: string | undefined;
  keywords?: string | undefined;
  onSearch?: ((value: string) => void) | undefined;
  onChange?: ((value: string) => void) | undefined;
};

export default function SearchInput(props: SearchInputProps) {
  const { className, placeholder, keywords, onSearch = () => {}, onChange = () => {} } = props;
  const [searchValue, setSearchValue] = useState(keywords);

  useEffect(() => {
    setSearchValue(keywords);
  }, [keywords]);

  return (
    <SearchWrap className={className}>
      <Icon icon="search" className="textTertiary" />
      <input
        name="resignationSearchInput"
        autoComplete="off"
        placeholder={placeholder || _l('搜索')}
        type="search"
        value={searchValue}
        onKeyUp={e => {
          if (e.keyCode === 13) {
            onSearch((e.target as HTMLInputElement).value);
          }
        }}
        onChange={e => {
          setSearchValue(e.target.value);
          onChange(e.target.value);
        }}
      />
    </SearchWrap>
  );
}
