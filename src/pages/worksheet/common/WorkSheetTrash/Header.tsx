import { forwardRef, Fragment, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { arrayOf, bool, func, number, shape, string } from 'prop-types';
import styled from 'styled-components';
import { Icon, Dialog } from 'ming-ui';
import WorkSheetFilter from 'worksheet/common/WorkSheetFilter';
import Pagination from 'worksheet/components/Pagination';
import SearchInput from 'worksheet/components/SearchInput';
import type { FormControl } from 'src/utils/controlTypes';

const Con = styled.div`
  height: 62px;
  display: flex;
  align-items: center;
  border-bottom: 1px solid var(--color-border-secondary) !important;
  margin: 0 -24px;
  padding: 0 var(--space-6);
  .queryInput {
    /* margin: 5px 16px 0 0; */
  }
  .pagination {
    line-height: 1em;
    margin-right: var(--space-2);
    border-radius: var(--radius-sm);
    &:hover {
      background: var(--color-background-hover);
    }
  }
  .worksheetFilterBtn {
    line-height: 1em;
    margin-top: 2px;
    margin-right: var(--space-3);
  }
`;

const Tip = styled.div`
  margin-top: 2px;
  color: var(--color-text-tertiary);
`;

const Clear = styled.span`
  margin-left: 10px;
  margin-top: 2px;
  font-weight: 600;
  cursor: pointer;
  color: var(--color-primary);
`;

const Title = styled.div`
  font-size: 17px;
  font-weight: 500;
`;

const Operate = styled.span`
  display: flex;
  align-items: center;
  .icon-worksheet_filter,
  .inputCon > .icon-search {
    &:hover {
      color: var(--color-primary) !important;
    }
  }
  .actionWrap {
    margin: 0 var(--space-2);
    display: inline-flex;
    height: 28px;
    align-items: center;
    border-radius: var(--radius-sm);
    padding: 0 5px;
    &:hover {
      background: var(--color-background-hover);
    }
  }
`;

const Close = styled.span`
  cursor: pointer;
  line-height: 1em;
  font-size: 22px;
  color: var(--color-text-tertiary);
  &:hover {
    color: var(--color-primary-text);
  }
`;

function Header(props: { controls?: FormControl[]; searchText?: string; [key: string]: any }, ref: React.ForwardedRef<{
  addFilterByControl: (control: FormControl) => void;
}>) {
  const {
    entityName,
    title,
    isCharge,
    projectId,
    appId,
    viewId,
    worksheetId,
    pageIndex,
    pageSize = 25,
    count = 0,
    errorCode,
    controls = [],
    loadRows = () => {},
    onClear = () => {},
    onCancel = () => {},
    changePageSize = () => {},
    changePageIndex = () => {},
  } = props;
  const filterComp = useRef<any>(undefined);
  const inputRef = useRef<any>(undefined);
  const [searchActive, setSearchActive] = useState<boolean | undefined>();
  const [searchText, setSearchText] = useState('');
  useImperativeHandle(ref, () => ({
    addFilterByControl: control => {
      try {
        filterComp.current.handleWorksheetHeadAddFilter(control);
      } catch (err) {
        console.log(err);
      }
    },
  }));
  useEffect(() => {
    if (!props.searchText) {
      try {
        inputRef.current.clear();
      } catch (err) {
        console.log(err);
      }
    }
  }, [props.searchText]);
  return (
    <Con>
      <div className="flex flexRow overflow_ellipsis">
        <Title className="overflow_ellipsis">{title}</Title>

        <Tip> {_l('%0%1天后将被自动删除', entityName, md.global.SysSettings.worksheetRowRecycleDays)} </Tip>
        {isCharge && errorCode !== 300016 && (
          <Clear
            onClick={() => {
              Dialog.confirm({
                title: <span style={{ color: 'var(--color-error-text)' }}>{_l('是否清空回收站')}</span>,
                buttonType: 'danger',
                anim: false,
                description: _l('清空后，记录无法恢复，请谨慎操作！'),
                onOk: onClear,
              });
            }}
          >
            {_l('立即清空')}
          </Clear>
        )}
      </div>
      <Operate>
        {errorCode !== 300016 && (
          <Fragment>
            <SearchInput
              ref={inputRef}
              active={searchActive}
              value={searchText}
              className="queryInput"
              onFocus={() => !searchActive && setSearchActive(true)}
              onBlur={() => searchActive && setSearchActive(false)}
              onOk={(value: string) => {
                setSearchText(value);
                loadRows({ pageIndex: 1, searchText: value });
              }}
              onClear={() => {
                loadRows({ pageIndex: 1, searchText: '' });
                setSearchActive(false);
              }}
            />
            <WorkSheetFilter
              type="trash"
              className="actionWrap"
              onlyUseEditing
              zIndex={1000}
              isCharge={isCharge}
              appId={appId}
              viewId={viewId}
              projectId={projectId}
              worksheetId={worksheetId}
              filterResigned={false}
              columns={controls}
              onChange={({ searchType, filterControls }) => {
                loadRows({ pageIndex: 1, searchType, filterControls });
              }}
            />
            <Pagination
              className="pagination"
              pageIndex={pageIndex}
              pageSize={pageSize}
              allCount={count}
              onPrev={() => {
                loadRows({ pageIndex: pageIndex - 1 });
              }}
              onNext={() => {
                loadRows({ pageIndex: pageIndex + 1 });
              }}
              changePageSize={changePageSize}
              changePageIndex={changePageIndex}
            />
          </Fragment>
        )}
        <Close onClick={onCancel}>
          <Icon icon="close" />
        </Close>
      </Operate>
    </Con>
  );
}

Header.propTypes = {
  isCharge: bool,
  searchText: string,
  title: string,
  projectId: string,
  appId: string,
  viewId: string,
  worksheetId: string,
  controls: arrayOf(shape({})),
  loadRows: func,
  onCancel: func,
  onClear: func,
  pageIndex: number,
  pageSize: number,
  count: number,
  changePageSize: func,
  changePageIndex: func,
};

export default forwardRef(Header as React.ForwardRefRenderFunction<
  { addFilterByControl: (control: FormControl) => void }, Parameters<typeof Header>[0]
>);
