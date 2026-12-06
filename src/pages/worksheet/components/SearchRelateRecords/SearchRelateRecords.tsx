import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import _, { debounce } from 'lodash';
import { func, string } from 'prop-types';
import styled from 'styled-components';
import { Icon, Input, Modal, Skeleton } from 'ming-ui';
import sheetAjax from 'src/api/worksheet';
import type { FormControl } from 'src/utils/controlTypes';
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

function Search(props) {
  const { enableClear = true, onChange = () => {} } = props;
  const [value, setValue] = useState('');
  const [focus, setFocus] = useState(false);
  const inputRef = useRef<any>(undefined);
  useEffect(() => {
    inputRef.current.focus();
  }, []);
  return (
    <SearchCon className={focus ? 'focus' : ''}>
      <Icon icon="search" className="textTertiary Font18" />
      <Input
        value={value}
        manualRef={ref => {
          inputRef.current = ref;
        }}
        placeholder={_l('搜索')}
        className="flex"
        onFocus={() => setFocus(true)}
        onBlur={() => setFocus(false)}
        onChange={v => {
          setValue(v);
          onChange(v);
        }}
      />
      {enableClear && value && (
        <Icon
          icon="cancel"
          className="Hand textTertiary Font16"
          onClick={() => {
            inputRef.current.value = '';
            onChange('');
            setValue('');
          }}
        />
      )}
    </SearchCon>
  );
}

export default function SearchRelateRecords(props) {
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
  }: { controls: FormControl[]; [key: string]: any } = props;
  const conRef = useRef<HTMLDivElement>(null);
  const [keyWords, setKeyWords] = useState('');
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(!onlySearchLoad);
  const [abnormal, setAbnormal] = useState(false);
  const [total, setTotal] = useState(0);
  const [queryArgs, setQueryArgs] = useState({
    pageIndex: 1,
    worksheetId,
    rowId: recordId,
    controlId,
    pageSize: 20,
  });
  const load = useCallback(
    debounce((args, cb = () => {}) => {
      setLoading(true);
      if (from === 21) {
        args.getType = 21;
      }

      sheetAjax.getRowRelationRows(args).then(res => {
        setLoading(false);
        if (res.resultCode !== 1) {
          setAbnormal(true);
          return;
        }

        setTotal(res.count);
        setList(old => _.uniqBy([...old, ...(res.data || [])], 'rowid'));
        cb(res.data || []);
      });
    }, 200),
    [],
  );

  function initLoad() {
    load({ ...queryArgs, pageIndex: 1 }, data => {
      if (data.length < 20) {
        return;
      }

      setQueryArgs(old => ({
        ...old,
        pageIndex: 2,
      }));
      load({ ...queryArgs, pageIndex: 2 });
    });
  }

  useEffect(() => {
    if (!onlySearchLoad) {
      initLoad();
    }
  }, []);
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
      {!abnormal && (
        <Search
          className="flex"
          onChange={value => {
            setKeyWords(value);
            setList([]);
            if (!(value || '').trim()) {
              if (onlySearchLoad) {
                return;
              } else {
                initLoad();
                return;
              }
            }

            setLoading(true);
            load({
              ...queryArgs,
              keyWords: value,
              pageIndex: 1,
            });
          }}
        />
      )}
      <RecordsCon
        ref={conRef}
        onScroll={() => {
          if (
            conRef.current.scrollHeight - conRef.current.scrollTop - conRef.current.clientHeight < 100 &&
            !loading &&
            list.length < total
          ) {
            setQueryArgs(old => ({
              ...old,
              pageIndex: old.pageIndex + 1,
            }));
            setLoading(true);
            load({
              keyWords,
              ...queryArgs,
              pageIndex: queryArgs.pageIndex + 1,
            });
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
                  onCancel();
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
              control={control}
              controls={controls}
              records={list.filter(r => !_.includes(hiddenRecordIds, r.rowid))}
              getCoverUrl={getCoverUrl}
              onCardClick={onCardClick}
              onDelete={deletedRecord => {
                onDelete(deletedRecord);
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
