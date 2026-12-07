type TrashColumn = { flex?: number | string | boolean; width?: number | string; name?: string; [key: string]: any };
type TrashCell = { [key: string]: any };
interface TrashProps { columns: TrashColumn[]; data: TrashCell[][]; [key: string]: any }
import { useCallback } from 'react';
import cx from 'classnames';
import _ from 'lodash';
import { arrayOf, bool, func, shape, string } from 'prop-types';
import styled from 'styled-components';
import { Icon, LoadDiv, Modal, ScrollView } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import SearchInput from 'src/pages/AppHomepage/AppCenter/components/SearchInput';

const Header = styled.div`
  height: 52px;
  display: flex;
  align-items: center;
  padding: 0 var(--space-6);
  border-bottom: 1px solid var(--color-border-secondary) !important;
`;

const Content = styled.div`
  height: calc(100% - 53px);
`;

const TableRow = styled.div`
  display: flex;
  align-items: center;
  height: 60px;
  border-bottom: 1px solid var(--color-border-primary);
  padding: 0 var(--space-3);
  .operateIcon {
    opacity: 0;
  }
  &:hover {
    background: var(--color-background-secondary);
    .operateIcon {
      opacity: 1;
    }
  }
`;

const TableHeaderCon = styled.div`
  padding: 0 var(--space-5);
`;

const TableHeader = styled(TableRow)`
  padding: 0 142px 0 var(--space-3);
  height: 40px;
  &:hover {
    background: inherit;
  }
`;

const TableBody = styled(ScrollView)`
  height: calc(100% - 60px) !important;
  overflow-y: auto;
`;
const TableBodyPadding = styled.div`
  padding: 0 var(--space-5);
  height: 100%;
`;

const Cell = styled.div`
  display: flex;
  align-items: center;
`;

const EmptyCon = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  flex-direction: column;
  height: calc(100% - 60px) !important;
  .emptyIcon {
    display: flex;
    justify-content: center;
    align-items: center;
    width: 130px;
    height: 130px;
    border-radius: var(--radius-circle);
    background: var(--color-background-secondary);
    .icon {
      color: var(--color-text-disabled);
      font-size: 66px;
    }
  }
`;

export default function AppTrash(props: TrashProps) {
  const {
    loading,
    title,
    desc,
    searchPlaceholder,
    columns = [],
    data = [],
    keyword = '',
    onRestore = () => {},
    onDelete = () => {},
    onCancel = () => {},
    onKeyWordChange = () => {},
    onScrollEnd = () => {},
  } = props;
  const debounceOnKeyWordChange = useCallback(_.debounce(onKeyWordChange, 300), []);
  return (
    <Modal
      visible
      width={976}
      type="fixed"
      bodyStyle={{ padding: 0, position: 'relative' }}
      closeStyle={{ width: '52px', height: '52px', lineHeight: '52px' }}
      onCancel={onCancel}
    >
      <Header>
        <div className="title Font17 textPrimary">{title}</div>
        <div className="desc flex Font13 textTertiary mTop4">{desc}</div>
        <div className="search mRight20">
          <SearchInput
            clickShowInput
            placeholder={searchPlaceholder}
            value={keyword}
            onChange={v => {
              if (!v) {
                onKeyWordChange(v);
              } else {
                debounceOnKeyWordChange(v);
              }
            }}
          />
        </div>
      </Header>
      {loading && !data.length && <LoadDiv className="mTop80" />}
      {!loading && !data.length && (
        <EmptyCon>
          <div className="emptyIcon">
            <Icon icon="recycle" />
          </div>
          <div className="Font17 textTertiary mTop16">
            {keyword ? _l('没有找到符合条件的结果') : _l('回收站暂无内容')}
          </div>
        </EmptyCon>
      )}
      {!!data.length && (
        <Content>
          {!!data.length && (
            <TableHeaderCon>
              <TableHeader>
                {columns.map((c: TrashColumn, i: number) => (
                  <Cell
                    key={i}
                    className={cx('Font14 textSecondary', { flex: c.flex })}
                    style={{
                      width: c.width,
                    }}
                  >
                    {c.name}
                  </Cell>
                ))}
              </TableHeader>
            </TableHeaderCon>
          )}
          <TableBody onScrollEnd={onScrollEnd}>
            <TableBodyPadding>
              {!!data.length &&
                data.map((cells: TrashCell[], rowKey: number) => (
                  <TableRow key={rowKey}>
                    {columns.map((c: TrashColumn, cellIndex: number) => (
                      <Cell
                        key={cellIndex}
                        className={c.flex ? 'flex' : ''}
                        style={{
                          width: c.width,
                        }}
                      >
                        {cells[cellIndex]}
                      </Cell>
                    ))}
                    <Tooltip title={_l('恢复')} placement="bottom">
                      <span className="mLeft40 mRight25">
                        <Icon
                          icon="restart"
                          className="operateIcon Font14 textTertiary Hand"
                          onClick={() => onRestore(rowKey)}
                        />
                      </span>
                    </Tooltip>
                    <Tooltip title={_l('彻底删除')} placement="bottom">
                      <span className="mRight35">
                        <Icon
                          icon="trash"
                          className="operateIcon Font16 textTertiary Hand"
                          onClick={() => onDelete(rowKey)}
                        />
                      </span>
                    </Tooltip>
                  </TableRow>
                ))}
              {loading && !!data.length && <LoadDiv className="mTop20" />}
            </TableBodyPadding>
          </TableBody>
        </Content>
      )}
    </Modal>
  );
}

AppTrash.propTypes = {
  loading: bool,
  keyword: string,
  title: string,
  searchPlaceholder: string,
  desc: string,
  columns: arrayOf(shape({})),
  data: arrayOf(arrayOf(shape({}))),
  onRestore: func,
  onDelete: func,
  onCancel: func,
  onKeyWordChange: func,
  onScrollEnd: func,
};
