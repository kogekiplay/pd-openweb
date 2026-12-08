export type QuickFilterInputProps = import('react').ComponentProps<typeof import('./index').default> & { isMultiple?: boolean | undefined; className?: string | undefined; originalFilterType?: number | undefined };
export type FilterValueProps<T> = Omit<QuickFilterInputProps, 'values'> & { values?: T[] | undefined };
type AreaValue = { id?: string | undefined; name?: string | undefined };
import { useRef, useState } from 'react';
import _ from 'lodash';
import { arrayOf, func, shape, string } from 'prop-types';
import styled from 'styled-components';
import { CityPicker, Icon, Input } from 'ming-ui';
import { BaseSelectedItem } from './Styles';

const Con = styled.div`
  display: flex;
  align-items: center;
  min-height: 32px;
  line-height: 32px;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-sm);
  border: 1px solid ${({ active }) => (active ? 'var(--color-primary)' : 'var(--border-color)')} !important;
  .clearIcon {
    display: none;
  }
  &:hover {
    .clearIcon {
      display: inline-block;
    }
  }
  ${({ isEmpty }) => (!isEmpty ? '&:hover { .downIcon { display: none;} }' : '')}
`;

const AreasCon = styled.div`
  cursor: pointer;
  flex: 1;
  overflow: hidden;
  font-size: var(--font-sm);
  min-height: 32px;
  padding: 0 0 0 10px;
`;

const StyledIcon = styled.i`
  cursor: pointer;
  font-size: var(--font-sm);
  color: var(--color-text-tertiary);
  margin-right: var(--space-2);
`;

const InputWrap = styled(Input)`
  font-size: var(--font-sm);
  color: var(--color-text-title) !important;
  height: 32px !important;
  &::-webkit-input-placeholder {
    color: var(--color-text-disabled);
  }
`;

export default function Areas(props: QuickFilterInputProps) {
  const { values = [], control = {}, isMultiple, onChange = () => {}, projectId } = props as FilterValueProps<AreaValue>;
  const [active, setActive] = useState<boolean | undefined>();
  const [search, setSearch] = useState<string | undefined>(undefined);
  const [keywords, setKeywords] = useState('');
  const [defaultValue, setDefaultValue] = useState<string | null>(null);
  // 搜索命中后暂存的那一项，确认时才并进 values
  const tempArea = useRef<{ name?: string; id?: string } | undefined>(undefined);
  const { enumDefault2, advancedSetting: { chooserange = 'CN', commcountries } = {} } = control;

  const onFetchData = _.debounce(value => {
    setKeywords(value);
  }, 500);

  const clearSearch = () => {
    if (!search) return;
    setSearch(isMultiple ? '' : undefined);
    setKeywords('');
  };

  return (
    <CityPicker
      search={keywords}
      destroyPopupOnHide
      defaultValue={defaultValue}
      chooserange={chooserange}
      commcountries={commcountries}
      level={enumDefault2}
      projectId={projectId}
      callback={(area: { id: string; path: string }[]) => {
        const last = _.last(area);

        if (last) {
          tempArea.current = {
            name: last.path,
            id: last.id,
          };
        }

        clearSearch();
      }}
      handleClose={() => {
        setActive(false);
        setDefaultValue(null);
        if (tempArea.current) {
          onChange({ values: isMultiple ? _.uniqBy([...values, tempArea.current], 'id') : [tempArea.current] });
        }

        clearSearch();
      }}
    >
      <Con isEmpty={!values.length} active={active}>
        <AreasCon
          onClick={() => {
            setActive(true);
          }}
        >
          {isMultiple &&
            values.map((v, i) => (
              <BaseSelectedItem key={i}>
                <span className="name ellipsis">{v.name}</span>
                <Icon
                  icon="delete"
                  className="textTertiary font10 Hand"
                  onClick={e => {
                    e.stopPropagation();
                    onChange({ values: values.filter(d => d.id !== v.id) });
                  }}
                />
              </BaseSelectedItem>
            ))}
          <InputWrap
            className="CityPicker-input-textCon"
            placeholder={isMultiple && values.length ? '' : _l('请选择')}
            value={isMultiple ? search || '' : search !== undefined ? search : (values[0] || { name: '' }).name}
            onChange={(value: string) => {
              setSearch(value);
              onFetchData(value);
            }}
          />
        </AreasCon>
        <StyledIcon className="icon icon-arrow-down-border downIcon" />
        {!!values.length && (
          <StyledIcon
            className="icon icon-cancel clearIcon"
            onClick={(e: import('react').MouseEvent) => {
              e.stopPropagation();
              onChange({ values: [] });
              tempArea.current = undefined;
              setDefaultValue('');
              if (search) {
                setSearch('');
                setKeywords('');
              }
            }}
          />
        )}
      </Con>
    </CityPicker>
  );
}

Areas.propTypes = {
  control: shape({}),
  values: arrayOf(string),
  onChange: func,
};
