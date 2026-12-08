import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { ComponentProps, UIEvent } from 'react';
import _, { debounce } from 'lodash';
import { func, string } from 'prop-types';
import styled from 'styled-components';
import { Icon, Input, Modal, Skeleton } from 'ming-ui';
import sheetAjax from 'src/api/worksheet';
import type { RecordRow } from 'src/utils/controlTypes';
import emptyImg from './empty.png';
import RecordCoverCardList from './RecordCoverCardList';

const Title = styled.div`
  font-size: var(--font-lg);
  font-weight: 600;
  color: var(--color-text-title);
  margin-left: var(--space-6);
`;

const SearchCon = styled.div`
  display: flex;
  margin: var(--space-4) var(--space-6) 0px;
  align-items: center;
  border-radius: var(--radius-sm);
  border: 1px solid var(--color-border-primary);
  padding: 0 10px;
  .ming.Input {
    padding: 0 6px;
    border: none;
  }
  input::placeholder {
    color: var(--color-text-disabled);
  }
  &.focus {
    border-color: var(--color-primary);
  }
`;

const RecordsCon = styled.div`
  padding: 10px var(--space-6);
  flex: 1;
  overflow: auto;
`;

const Empty = styled.div`
  font-size: var(--font-md);
  color: var(--color-text-tertiary);
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  img {
    width: 130px;
    margin-bottom: 14px;
  }
`;

const NewRecordButton = styled.div`
  margin-top: var(--space-5);
  height: 38px;
  border-radius: var(--radius-pill);
  background-color: var(--color-primary);
  padding: 0 var(--space-6);
  color: var(--color-white);
  display: flex;
  align-items: center;
  cursor: pointer;
  &:hover {
    background: var(--color-primary-dark);
  }
`;

function Search({ onChange }: { onChange: (value: string) => void }) {
  const [value, setValue] = useState('');
  const [focus, setFocus] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    inputRef.current?.focus();
  }, []);
  return (
    <SearchCon className={focus ? 'focus' : ''}>
      <Icon icon="search" className="textTertiary Font18" />
      <Input
        value={value}
        manualRef={inputRef}
        placeholder={_l('搜索')}
        className="flex"
        onFocus={() => setFocus(true)}
        onBlur={() => setFocus(false)}
        onChange={v => {
          setValue(v);
          onChange(v);
        }}
      />
      {value && (
        <Icon
          icon="cancel"
          className="Hand textTertiary Font16"
          onClick={() => {
            onChange('');
            setValue('');
          }}
        />
      )}
    </SearchCon>
  );
}

type Props = Omit<ComponentProps<typeof RecordCoverCardList>, 'records' | 'controls'> & {
  controls?: ComponentProps<typeof RecordCoverCardList>['controls'];
  from?: number | undefined;
  allowAdd?: boolean | undefined;
  title?: string | undefined;
  worksheetId?: string | undefined;
  recordId?: string | undefined;
  controlId?: string | undefined;
  hiddenRecordIds?: string[] | undefined;
  onlySearchLoad?: boolean | undefined;
  onCancel?: (() => void) | undefined;
  onNewRecord?: (() => void) | undefined;
};

const PAGE_SIZE = 20;

export default function SearchRelateRecords(props: Props) {
  const {
    from,
    allowAdd,
    title,
    worksheetId,
    recordId,
    controlId,
    control,
    controls = [],
    hiddenRecordIds = [],
    sourceEntityName,
    getCoverUrl,
    onlySearchLoad = true,
    onCancel,
    onDelete,
    onCardClick,
    onNewRecord = () => {},
    ...rest
  } = props;
  const [keyWords, setKeyWords] = useState('');
  const [list, setList] = useState<RecordRow[]>([]);
  const [loading, setLoading] = useState(!onlySearchLoad);
  const [abnormal, setAbnormal] = useState(false);
  const [total, setTotal] = useState(0);
  const query = useRef({ generation: 0, pageIndex: 1, pending: false, keyWords: '' });
  const load = useMemo(
    () =>
      debounce(
        async (args: Parameters<typeof sheetAjax.getRowRelationRows>[0], generation: number, preload: boolean) => {
          if (query.current.generation !== generation) return;
          try {
            const res = await sheetAjax.getRowRelationRows(args);
            if (query.current.generation !== generation) return;
            if (res.resultCode !== 1) {
              setAbnormal(true);
              return;
            }

            const rows = (res.data || []) as RecordRow[];
            setTotal(res.count);
            setList(old => _.uniqBy([...old, ...rows], 'rowid'));
            if (preload && rows.length >= PAGE_SIZE) {
              query.current.pageIndex = 2;
              load({ ...args, pageIndex: 2 }, generation, false);
            }
          } catch {
            if (query.current.generation === generation) setAbnormal(true);
          } finally {
            if (query.current.generation === generation && (!preload || query.current.pageIndex === 1)) {
              query.current.pending = false;
              setLoading(false);
            }
          }
        },
        200,
      ),
    [],
  );

  const queryArgs = useMemo(
    () => ({ worksheetId, rowId: recordId, controlId, pageSize: PAGE_SIZE, ...(from === 21 ? { getType: 21 } : {}) }),
    [worksheetId, recordId, controlId, from],
  );
  const resetQuery = useCallback(
    (value: string) => {
      load.cancel();
      const generation = query.current.generation + 1;
      const hasKeyword = !!value.trim();
      const pending = hasKeyword || !onlySearchLoad;
      query.current = { generation, pageIndex: 1, pending, keyWords: value };
      setKeyWords(value);
      setList([]);
      setTotal(0);
      setAbnormal(false);
      setLoading(pending);
      if (pending) {
        load({ ...queryArgs, ...(hasKeyword ? { keyWords: value } : {}), pageIndex: 1 }, generation, !hasKeyword);
      }
    },
    [load, onlySearchLoad, queryArgs],
  );

  useLayoutEffect(() => {
    resetQuery(query.current.keyWords);
    return () => {
      ++query.current.generation;
      load.cancel();
    };
  }, [load, resetQuery]);
  return (
    <Modal
      visible
      className="searchRelateRecordsModal"
      type="fixed"
      footer={null}
      onCancel={onCancel}
      width={1095}
      bodyStyle={{ padding: '14px 0px', display: 'flex', flexDirection: 'column' }}
    >
      <Title>{title}</Title>
      {!abnormal && <Search onChange={resetQuery} />}
      <RecordsCon
        onScroll={({ currentTarget }: UIEvent<HTMLDivElement>) => {
          const current = query.current;
          if (
            currentTarget.scrollHeight - currentTarget.scrollTop - currentTarget.clientHeight < 100 &&
            !current.pending &&
            !loading &&
            list.length < total
          ) {
            current.pending = true;
            setLoading(true);
            load(
              { ...queryArgs, keyWords: current.keyWords, pageIndex: ++current.pageIndex },
              current.generation,
              false,
            );
          }
        }}
      >
        {loading && !list.length && (
          <div style={{ padding: 10 }}>
            <Skeleton
              style={{ flex: 1 }}
              direction="column"
              widths={['30%', '40%', '90%', '60%']}
              active
              itemStyle={{ marginBottom: '10px' }}
            />
          </div>
        )}
        {!loading &&
          !keyWords &&
          !list.length &&
          (abnormal ? (
            <Empty>{_l('无权限')}</Empty>
          ) : (
            <Empty>
              <img src={emptyImg} alt="" />
              {_l('请输入关键词进行搜索')}
            </Empty>
          ))}
        {!loading && !!keyWords && !list.length && (
          <Empty>
            <img src={emptyImg} alt="" />
            <div className="Font16 textTertiary">{_l('没有搜索结果')}</div>
            {allowAdd && (
              <NewRecordButton
                onClick={() => {
                  onNewRecord();
                  onCancel?.();
                }}
              >
                <Icon icon="plus" className="Font13 mRight5 textWhite" />
                {_l('新建%0', sourceEntityName)}
              </NewRecordButton>
            )}
          </Empty>
        )}
        {!!list.length && (
          <Fragment>
            <RecordCoverCardList
              {...(control === undefined ? {} : { control })}
              controls={controls}
              records={list.filter(r => !_.includes(hiddenRecordIds, r.rowid))}
              getCoverUrl={getCoverUrl}
              onCardClick={onCardClick}
              onDelete={deletedRecord => {
                onDelete?.(deletedRecord);
                setList(old => old.filter(r => r.rowid !== deletedRecord.rowid));
              }}
              {...rest}
            />
          </Fragment>
        )}
      </RecordsCon>
    </Modal>
  );
}

SearchRelateRecords.propTypes = {
  title: string,
  worksheetId: string,
  controlId: string,
  recordId: string,
  getCoverUrl: func,
  onCancel: func,
};
