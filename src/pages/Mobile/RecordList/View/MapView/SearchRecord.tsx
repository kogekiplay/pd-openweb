import { useEffect, useMemo, useState } from 'react';
import { connect } from 'react-redux';
import { bindActionCreators } from 'redux';
import { DndProvider } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import { AutoComplete } from 'antd';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import { getSearchData } from 'worksheet/views/util';
import * as baseAction from 'src/pages/worksheet/redux/actions';
import * as viewActions from 'src/pages/worksheet/redux/actions/mapView';
import type { RootState } from 'src/redux/types';
import { browserIsMobile } from 'src/utils/common';
import { htmlDecodeReg, htmlEncodeReg } from 'src/utils/common';
import { renderText as renderCellText } from 'src/utils/control';

const Wrapper = styled.div`
  border-radius: var(--radius-sm);
  margin-right: -33px;
  width: 100%;
  position: absolute;
  z-index: 9;
  top: 6px;
  padding: 0 10px;
  .ant-select-auto-complete {
    z-index: 2;
    width: 100%;
    box-shadow: var(--shadow-lg);
  }
  .ant-select-open .ant-select-input {
    border-radius: var(--radius-sm) var(--radius-sm) 0 0;
  }
  .ant-select-dropdown {
    z-index: 1;
    top: 43px !important;
  }
  .ant-select-item {
    font-weight: initial !important;
  }
  .highlig {
    color: var(--color-primary-text);
  }
`;

const InputWrapper = styled.div`
  padding: 10px 15px;
  background-color: var(--color-background-primary);
  border-bottom: 1px solid var(--color-border-secondary);
  border-radius: var(--radius-sm);
  input {
    border: 0;
    padding: 0 0 0 5px;
    width: 100%;
    background: transparent;
    color: var(--color-text-primary);
    &::placeholder {
      color: var(--color-text-placeholder);
    }
  }
  .line {
    width: 1px;
    height: 15px;
    background: var(--color-border-primary);
  }
  .cursorInitial {
    cursor: initial;
  }
`;

const highlightMessageText = (keyword: string, content: any) => {
  content = htmlDecodeReg(content);
  const reg = new RegExp(_.escapeRegExp(keyword), 'gi');
  const newKeyword = reg.exec(content)![0]!;
  content = htmlEncodeReg(content.replace(new RegExp(newKeyword, 'g'), '*#span1#*' + newKeyword + '*#span2#*'));
  content = content.replace(/\*#span1#\*/g, '<span class="highlig">').replace(/\*#span2#\*/g, '</span>');
  return content;
};

const searchResult = (query: string, queryKey: any, data: any) => {
  return data
    .filter((item: any) => {
      const target = item[queryKey].toLowerCase();
      return target ? target.includes(query.toLowerCase()) : false;
    })
    .map((record: any, idx: number) => {
      return {
        value: `${idx}`,
        record,
        label: <div dangerouslySetInnerHTML={{ __html: highlightMessageText(query, record[queryKey]) }}></div>,
      };
    });
};

function SearchRecord(props: any) {
  const { searchData, controls, view, updateSearchRecord } = props;
  const data = searchData?.data || [];
  const queryKey = searchData?.queryKey;

  const titleField = controls?.find((m: any) => m.controlId === queryKey);

  const searchRecordData = useMemo(() => {
    if (!titleField || !data.length) return [];

    return data.map((item: any) => ({
      ...item,
      [queryKey]: renderCellText({ ...titleField, value: item[queryKey] }),
    }));
  }, [data, queryKey, titleField]);

  const [open, setOpen] = useState(false);
  const [options, setOptions] = useState<{ record: { rowid: string }; value: string; label: import('react').ReactNode }[]>([]);
  const [activeRecord, setSearchRecord] = useState<{ rowid: string } | null>();
  const [value, setValue] = useState('');
  const activeIndex = activeRecord ? _.findIndex(options, op => op.record.rowid === activeRecord.rowid) : 0;
  const isMobile = browserIsMobile();

  useEffect(() => {
    updateSearchRecord(view, activeRecord);
  }, [activeRecord]);

  const handleSearch = (value: string) => {
    if (value) {
      setOptions(searchResult(value, queryKey, searchRecordData));
    } else {
      setOptions([]);
      setSearchRecord(null);
    }

    setOpen(true);
  };

  const onSelect = (_data: string, { record }: { record: any }) => {
    setSearchRecord(record);
    setOpen(false);
  };

  const disable = _.isEmpty(options);

  return (
    <Wrapper className="mapSearchRecordAutoComplete">
      <AutoComplete
        autoFocus
        getPopupContainer={() => document.querySelector<HTMLElement>('.mapSearchRecordAutoComplete')!}
        value={activeRecord ? activeIndex.toString() : null}
        options={options}
        onSelect={onSelect}
        showSearch={{ onSearch: handleSearch }}
        open={open}
      >
        <InputWrapper className="flexRow valignWrapper">
          <Icon className="textTertiary Font18" icon="search" />
          <div className="flex">
            <input
              name="mapViewSearchRecord"
              autoComplete="off"
              value={value}
              onChange={event => {
                setValue(event.target.value);
              }}
              onClick={() => setOpen(true)}
              placeholder={_l('搜索记录')}
              onKeyDown={event => {
                if (event.which === 13 && options.length) {
                  const index = activeRecord ? (activeIndex === options.length - 1 ? 0 : activeIndex + 1) : 0;
                  const { record } = options[index]!;
                  setSearchRecord(record);
                  setOpen(false);
                }
              }}
            />
          </div>
          {!_.isEmpty(value) && (
            <span className="textTertiary">
              {activeRecord ? activeIndex + 1 : activeIndex}/{options.length}
            </span>
          )}
          <span className="line mLeft15 mRight15"></span>
          <Tooltip title={disable || isMobile ? null : _l('上一条')}>
            <div
              className={cx('flexRow alignItemsCenter justifyContentCenter', { pointer: !disable })}
              style={{ minWidth: 36, minHeight: 36, margin: '-8px 0' }}
              onClick={() => {
                if (disable) return;
                const index = activeIndex === 0 ? options.length - 1 : activeIndex - 1;
                const { record } = options[index]!;
                setSearchRecord(record);
              }}
            >
              <Icon
                className={cx('textTertiary Font18', { textDisabled: disable, cursorInitial: disable })}
                icon="expand_less"
              />
            </div>
          </Tooltip>
          <Tooltip title={disable || isMobile ? null : _l('下一条')}>
            <div
              className={cx('flexRow alignItemsCenter justifyContentCenter', { pointer: !disable })}
              style={{ minWidth: 36, minHeight: 36, margin: '-8px 0' }}
              onClick={() => {
                if (disable) return;
                const index = activeRecord ? (activeIndex === options.length - 1 ? 0 : activeIndex + 1) : 0;
                const { record } = options[index]!;
                setSearchRecord(record);
              }}
            >
              <Icon
                className={cx('textTertiary Font18', { textDisabled: disable, cursorInitial: disable })}
                icon="expand_more"
              />
            </div>
          </Tooltip>
        </InputWrapper>
      </AutoComplete>
    </Wrapper>
  );
}

const ConnectedSearchRecord = connect(
  (state: RootState) => ({
    ..._.pick(state.sheet, ['mapView', 'worksheetInfo', 'filters', 'controls', 'sheetSwitchPermit', 'sheetButtons']),
    searchData: getSearchData(state.sheet),
  }),
  dispatch => bindActionCreators({ ...viewActions, ...baseAction }, dispatch),
)(SearchRecord);

export default function SearchRecordCon(props: any) {
  return (
    <DndProvider context={window} backend={HTML5Backend}>
      <ConnectedSearchRecord {...props} />
    </DndProvider>
  );
}
